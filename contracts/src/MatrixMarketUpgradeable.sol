// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import "./interfaces/IOracle.sol";
import "./interfaces/IIRM.sol";

/**
 * @title MatrixMarketUpgradeable
 * @notice Isolated lending market with index-based interest, e-mode, reserve factor,
 *         caps, debt ceiling, flash loans, and UUPS upgradeability.
 *         Designed for Aave V3 / Morpho-like parity on RWA collateral.
 * @dev Owner controls risk parameters. Interest accrues continuously via indices.
 */
contract MatrixMarketUpgradeable is Initializable, UUPSUpgradeable, OwnableUpgradeable {
    using SafeERC20 for IERC20;

    uint256 public constant WAD = 1e18;
    uint256 public constant UTILIZATION_CAP = 0.95e18;
    uint256 public constant FLASH_PREMIUM_BPS = 9; // 9 basis points
    uint256 public constant MAX_LLTV = 0.95e18;
    uint256 public constant SEVERE_HF_THRESHOLD = 0.95e18;

    IERC20 public loanToken;
    IERC20 public collateralToken;
    IOracle public oracle;
    IIRM public irm;

    uint256 public baseLltv;
    uint256 public eModeLltv; // 0 = disabled
    uint256 public reserveFactor; // default 10%
    uint256 public liquidationIncentive; // default 5% (1.05e18)
    uint256 public supplyCap;
    uint256 public borrowCap;
    uint256 public debtCeiling; // 0 = unlimited

    bool public paused;

    uint256 public supplyIndex;
    uint256 public borrowIndex;
    uint256 public lastAccrual;

    uint256 public totalSupplyShares;
    uint256 public totalBorrowShares;

    mapping(address => uint256) public supplyShares;
    mapping(address => uint256) public borrowShares;
    mapping(address => uint256) public collateralBalance;

    uint256 public protocolReserves;

    event Supply(address indexed user, uint256 assets, uint256 shares);
    event Withdraw(address indexed user, uint256 assets, uint256 shares);
    event Borrow(address indexed user, uint256 assets, uint256 shares);
    event Repay(address indexed user, uint256 assets, uint256 shares);
    event SupplyCollateral(address indexed user, uint256 amount);
    event WithdrawCollateral(address indexed user, uint256 amount);
    event Liquidate(address indexed liquidator, address indexed borrower, uint256 repayAssets, uint256 seized);
    event FlashLoan(address indexed receiver, uint256 amount, uint256 premium);
    event InterestAccrued(uint256 supplyIndex, uint256 borrowIndex);
    event EModeSet(uint256 lltv);
    event ReserveFactorSet(uint256 rf);
    event CapsUpdated(uint256 supplyCap, uint256 borrowCap);
    event DebtCeilingUpdated(uint256 ceiling);
    event PausedUpdated(bool paused);
    event LiquidationIncentiveUpdated(uint256 incentive);
    event ReservesWithdrawn(address indexed to, uint256 amount);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(
        address _loan,
        address _collateral,
        address _oracle,
        address _irm,
        uint256 _lltv,
        address _owner
    ) external initializer {
        require(_lltv > 0 && _lltv <= MAX_LLTV, "bad lltv");
        __Ownable_init(_owner);
        __UUPSUpgradeable_init();

        loanToken = IERC20(_loan);
        collateralToken = IERC20(_collateral);
        oracle = IOracle(_oracle);
        irm = IIRM(_irm);
        baseLltv = _lltv;
        reserveFactor = 0.1e18;
        liquidationIncentive = 1.05e18;
        supplyIndex = WAD;
        borrowIndex = WAD;
        lastAccrual = block.timestamp;
    }

    function _authorizeUpgrade(address) internal override onlyOwner {}

    modifier notPaused() {
        require(!paused, "paused");
        _;
    }

    // ──────────────────────────── Accrual ────────────────────────────

    function accrueInterest() public {
        uint256 dt = block.timestamp - lastAccrual;
        if (dt == 0) return;

        uint256 totalSupply = totalSupplyAssets();
        uint256 totalBorrow = totalBorrowAssets();

        if (totalBorrow > 0 && totalSupply > 0) {
            uint256 util = (totalBorrow * WAD) / totalSupply;
            uint256 borrowRate = irm.borrowRate(util);
            uint256 interest = (totalBorrow * borrowRate * dt) / WAD;
            if (interest > 0) {
                uint256 reserveShare = (interest * reserveFactor) / WAD;
                uint256 supplyShare = interest - reserveShare;

                if (totalBorrowShares > 0) {
                    borrowIndex = (borrowIndex * (totalBorrow + interest)) / totalBorrow;
                }
                if (totalSupplyShares > 0) {
                    supplyIndex = (supplyIndex * (totalSupply + supplyShare)) / totalSupply;
                }
                protocolReserves += reserveShare;
            }
        }

        lastAccrual = block.timestamp;
        emit InterestAccrued(supplyIndex, borrowIndex);
    }

    function totalSupplyAssets() public view returns (uint256) {
        return totalSupplyShares == 0 ? 0 : (totalSupplyShares * supplyIndex) / WAD;
    }

    function totalBorrowAssets() public view returns (uint256) {
        return totalBorrowShares == 0 ? 0 : (totalBorrowShares * borrowIndex) / WAD;
    }

    function userSupplyAssets(address user) public view returns (uint256) {
        return supplyShares[user] == 0 ? 0 : (supplyShares[user] * supplyIndex) / WAD;
    }

    function userBorrowAssets(address user) public view returns (uint256) {
        return borrowShares[user] == 0 ? 0 : (borrowShares[user] * borrowIndex) / WAD;
    }

    function getUtilization() public view returns (uint256) {
        uint256 s = totalSupplyAssets();
        return s == 0 ? 0 : (totalBorrowAssets() * WAD) / s;
    }

    function availableLiquidity() public view returns (uint256) {
        uint256 s = totalSupplyAssets();
        uint256 b = totalBorrowAssets();
        return s > b ? s - b : 0;
    }

    // ──────────────────────────── Core Actions ────────────────────────────

    function supply(uint256 assets) external notPaused {
        require(assets > 0, "zero");
        accrueInterest();
        if (supplyCap > 0) {
            require(totalSupplyAssets() + assets <= supplyCap, "supply cap");
        }

        uint256 shares = (assets * WAD) / supplyIndex;
        require(shares > 0, "shares zero");

        supplyShares[msg.sender] += shares;
        totalSupplyShares += shares;

        loanToken.safeTransferFrom(msg.sender, address(this), assets);
        emit Supply(msg.sender, assets, shares);
    }

    function withdraw(uint256 assets) external notPaused {
        require(assets > 0, "zero");
        accrueInterest();

        uint256 shares = (assets * WAD) / supplyIndex;
        require(supplyShares[msg.sender] >= shares, "insufficient");

        supplyShares[msg.sender] -= shares;
        totalSupplyShares -= shares;

        require(availableLiquidity() >= assets, "insufficient liquidity");
        loanToken.safeTransfer(msg.sender, assets);
        emit Withdraw(msg.sender, assets, shares);
    }

    function supplyCollateral(uint256 amount) external notPaused {
        require(amount > 0, "zero");
        collateralBalance[msg.sender] += amount;
        collateralToken.safeTransferFrom(msg.sender, address(this), amount);
        emit SupplyCollateral(msg.sender, amount);
    }

    function withdrawCollateral(uint256 amount) external notPaused {
        require(amount > 0, "zero");
        require(collateralBalance[msg.sender] >= amount, "insufficient");
        collateralBalance[msg.sender] -= amount;
        require(healthFactor(msg.sender) >= WAD, "unhealthy");
        collateralToken.safeTransfer(msg.sender, amount);
        emit WithdrawCollateral(msg.sender, amount);
    }

    function borrow(uint256 assets) external notPaused {
        require(assets > 0, "zero");
        accrueInterest();

        if (borrowCap > 0) {
            require(totalBorrowAssets() + assets <= borrowCap, "borrow cap");
        }
        if (debtCeiling > 0) {
            require(totalBorrowAssets() + assets <= debtCeiling, "debt ceiling");
        }

        uint256 newUtil = totalSupplyAssets() == 0
            ? type(uint256).max
            : ((totalBorrowAssets() + assets) * WAD) / totalSupplyAssets();
        require(newUtil <= UTILIZATION_CAP, "utilization cap");

        require(availableLiquidity() >= assets, "insufficient liquidity");

        uint256 shares = (assets * WAD) / borrowIndex;
        require(shares > 0, "shares zero");

        borrowShares[msg.sender] += shares;
        totalBorrowShares += shares;

        require(healthFactor(msg.sender) >= WAD, "unhealthy");

        loanToken.safeTransfer(msg.sender, assets);
        emit Borrow(msg.sender, assets, shares);
    }

    function repay(uint256 assets) external notPaused {
        require(assets > 0, "zero");
        accrueInterest();

        uint256 debt = userBorrowAssets(msg.sender);
        uint256 repayAmt = assets > debt ? debt : assets;
        uint256 shares = (repayAmt * WAD) / borrowIndex;
        if (shares > borrowShares[msg.sender]) shares = borrowShares[msg.sender];

        borrowShares[msg.sender] -= shares;
        totalBorrowShares -= shares;

        loanToken.safeTransferFrom(msg.sender, address(this), repayAmt);
        emit Repay(msg.sender, repayAmt, shares);
    }

    function liquidate(address borrower, uint256 repayAssets) external notPaused {
        require(borrower != msg.sender, "self");
        accrueInterest();
        require(healthFactor(borrower) < WAD, "healthy");

        uint256 maxRepay = (userBorrowAssets(borrower) * getCloseFactor(borrower)) / WAD;
        require(repayAssets <= maxRepay && repayAssets > 0, "exceeds close factor");

        uint256 seized = estimateSeize(borrower, repayAssets);
        require(seized <= collateralBalance[borrower], "insufficient coll");

        uint256 shares = (repayAssets * WAD) / borrowIndex;
        if (shares > borrowShares[borrower]) shares = borrowShares[borrower];

        borrowShares[borrower] -= shares;
        totalBorrowShares -= shares;
        collateralBalance[borrower] -= seized;

        loanToken.safeTransferFrom(msg.sender, address(this), repayAssets);
        collateralToken.safeTransfer(msg.sender, seized);

        emit Liquidate(msg.sender, borrower, repayAssets, seized);
    }

    // ──────────────────────────── Flash Loans ────────────────────────────

    function flashLoan(address receiver, uint256 amount, bytes calldata data) external notPaused {
        require(amount > 0, "zero");
        require(amount <= availableLiquidity(), "insufficient liquidity");

        uint256 premium = getFlashLoanPremium(amount);
        uint256 balanceBefore = loanToken.balanceOf(address(this));

        loanToken.safeTransfer(receiver, amount);

        (bool success, bytes memory ret) = receiver.call(
            abi.encodeWithSignature(
                "onFlashLoan(address,uint256,uint256,bytes)",
                msg.sender,
                amount,
                premium,
                data
            )
        );
        require(success, "callback failed");

        // Pull repayment (receiver must have approved)
        loanToken.safeTransferFrom(receiver, address(this), amount + premium);

        uint256 balanceAfter = loanToken.balanceOf(address(this));
        require(balanceAfter >= balanceBefore + premium, "premium not received");

        protocolReserves += premium;
        emit FlashLoan(receiver, amount, premium);
    }

    function getFlashLoanPremium(uint256 amount) public pure returns (uint256) {
        return (amount * FLASH_PREMIUM_BPS) / 10_000;
    }

    // ──────────────────────────── Admin ────────────────────────────

    function setEMode(uint256 lltv) external onlyOwner {
        require(lltv == 0 || (lltv > baseLltv && lltv <= MAX_LLTV), "bad e-mode");
        eModeLltv = lltv;
        emit EModeSet(lltv);
    }

    function setReserveFactor(uint256 rf) external onlyOwner {
        require(rf <= 0.5e18, "rf too high");
        reserveFactor = rf;
        emit ReserveFactorSet(rf);
    }

    function setCaps(uint256 _supplyCap, uint256 _borrowCap) external onlyOwner {
        supplyCap = _supplyCap;
        borrowCap = _borrowCap;
        emit CapsUpdated(_supplyCap, _borrowCap);
    }

    function setBorrowCap(uint256 _borrowCap) external onlyOwner {
        borrowCap = _borrowCap;
        emit CapsUpdated(supplyCap, _borrowCap);
    }

    function setDebtCeiling(uint256 _ceiling) external onlyOwner {
        debtCeiling = _ceiling;
        emit DebtCeilingUpdated(_ceiling);
    }

    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
        emit PausedUpdated(_paused);
    }

    function setLiquidationIncentive(uint256 _incentive) external onlyOwner {
        require(_incentive >= 1e18 && _incentive <= 1.15e18, "incentive bounds");
        liquidationIncentive = _incentive;
        emit LiquidationIncentiveUpdated(_incentive);
    }

    function withdrawReserves(address to, uint256 amount) external onlyOwner {
        require(amount <= protocolReserves, "insufficient reserves");
        require(amount <= availableLiquidity(), "insufficient liquidity");
        protocolReserves -= amount;
        loanToken.safeTransfer(to, amount);
        emit ReservesWithdrawn(to, amount);
    }

    // ──────────────────────────── Views ────────────────────────────

    function getEffectiveLLTV() public view returns (uint256) {
        return eModeLltv > 0 ? eModeLltv : baseLltv;
    }

    function eModeEnabled() external view returns (bool) {
        return eModeLltv > 0;
    }

    function baseLLTV() external view returns (uint256) {
        return baseLltv;
    }

    function eModeLLTV() external view returns (uint256) {
        return eModeLltv;
    }

    function healthFactor(address user) public view returns (uint256) {
        uint256 debt = userBorrowAssets(user);
        if (debt == 0) return type(uint256).max;
        uint256 coll = collateralBalance[user];
        if (coll == 0) return 0;
        uint256 price = oracle.price();
        uint256 collValue = (coll * price) / WAD;
        uint256 maxDebt = (collValue * getEffectiveLLTV()) / WAD;
        return (maxDebt * WAD) / debt;
    }

    function maxBorrow(address user) public view returns (uint256) {
        uint256 coll = collateralBalance[user];
        if (coll == 0) return 0;
        uint256 price = oracle.price();
        uint256 collValue = (coll * price) / WAD;
        uint256 capacity = (collValue * getEffectiveLLTV()) / WAD;
        uint256 debt = userBorrowAssets(user);
        return capacity > debt ? capacity - debt : 0;
    }

    function getCloseFactor(address user) public view returns (uint256) {
        uint256 hf = healthFactor(user);
        if (hf >= SEVERE_HF_THRESHOLD) return 0.5e18;
        return WAD;
    }

    function estimateSeize(address /*borrower*/, uint256 repayAssets) public view returns (uint256) {
        uint256 price = oracle.price();
        if (price == 0) return 0;
        return (repayAssets * liquidationIncentive * WAD) / price;
    }

    function getDistanceToLiquidation(address user) public view returns (uint256) {
        uint256 debt = userBorrowAssets(user);
        if (debt == 0) return WAD;
        uint256 coll = collateralBalance[user];
        if (coll == 0) return 0;
        uint256 price = oracle.price();
        uint256 collValue = (coll * price) / WAD;
        uint256 maxDebt = (collValue * getEffectiveLLTV()) / WAD;
        if (maxDebt <= debt) return 0;
        // Relative price buffer until HF=1: (maxDebt - debt) / maxDebt
        return ((maxDebt - debt) * WAD) / maxDebt;
    }

    function getAvailableToBorrow(address user) public view returns (uint256) {
        uint256 byHF = maxBorrow(user);
        uint256 byLiq = availableLiquidity();
        uint256 byUtil = 0;
        uint256 s = totalSupplyAssets();
        if (s > 0) {
            uint256 maxBorrowTotal = (s * UTILIZATION_CAP) / WAD;
            uint256 b = totalBorrowAssets();
            byUtil = maxBorrowTotal > b ? maxBorrowTotal - b : 0;
        }
        uint256 byCap = borrowCap == 0 ? type(uint256).max : (borrowCap > totalBorrowAssets() ? borrowCap - totalBorrowAssets() : 0);
        uint256 byCeiling = debtCeiling == 0 ? type(uint256).max : (debtCeiling > totalBorrowAssets() ? debtCeiling - totalBorrowAssets() : 0);

        uint256 min1 = byHF < byLiq ? byHF : byLiq;
        uint256 min2 = byUtil < byCap ? byUtil : byCap;
        uint256 min3 = min1 < min2 ? min1 : min2;
        return min3 < byCeiling ? min3 : byCeiling;
    }

    function getRates() public view returns (uint256 borrowRatePerSecond, uint256 supplyRatePerSecond) {
        uint256 util = getUtilization();
        borrowRatePerSecond = irm.borrowRate(util);
        supplyRatePerSecond = (borrowRatePerSecond * util * (WAD - reserveFactor)) / (WAD * WAD);
    }

    function getRatesAtUtilization(uint256 util) external view returns (uint256 borrowRatePerSecond, uint256 supplyRatePerSecond) {
        borrowRatePerSecond = irm.borrowRate(util);
        supplyRatePerSecond = (borrowRatePerSecond * util * (WAD - reserveFactor)) / (WAD * WAD);
    }

    function getAnnualizedRates() external view returns (uint256 borrowAPY, uint256 supplyAPY) {
        (uint256 br, uint256 sr) = getRates();
        // Simple annualized (not continuous) for display; continuous can be computed off-chain
        borrowAPY = br * 365 days;
        supplyAPY = sr * 365 days;
    }

    function getMarketSnapshot()
        external
        view
        returns (
            uint256 supplyAssets,
            uint256 borrowAssets,
            uint256 util,
            uint256 availLiq,
            uint256 borrowRate,
            uint256 supplyRate,
            uint256 price,
            uint256 supplyCap_,
            uint256 borrowCap_
        )
    {
        supplyAssets = totalSupplyAssets();
        borrowAssets = totalBorrowAssets();
        util = getUtilization();
        availLiq = availableLiquidity();
        (borrowRate, supplyRate) = getRates();
        price = oracle.price();
        supplyCap_ = supplyCap;
        borrowCap_ = borrowCap;
    }

    function getAccruedUserPosition(address user)
        external
        view
        returns (uint256 supplied, uint256 borrowed, uint256 collateral, uint256 hf, uint256 maxB)
    {
        supplied = userSupplyAssets(user);
        borrowed = userBorrowAssets(user);
        collateral = collateralBalance[user];
        hf = healthFactor(user);
        maxB = maxBorrow(user);
    }

    function getRiskIndicators(address user)
        external
        view
        returns (
            uint256 hf,
            uint256 currentLTV,
            uint256 liqPrice,
            uint256 borrowCapacity,
            bool lowHFWarning,
            bool highUtilWarning
        )
    {
        hf = healthFactor(user);
        uint256 debt = userBorrowAssets(user);
        uint256 coll = collateralBalance[user];
        uint256 price = oracle.price();
        if (coll > 0 && price > 0) {
            uint256 collValue = (coll * price) / WAD;
            currentLTV = collValue > 0 ? (debt * WAD) / collValue : 0;
            // Liq price: price at which HF=1
            if (debt > 0 && getEffectiveLLTV() > 0) {
                liqPrice = (debt * WAD * WAD) / (coll * getEffectiveLLTV());
            }
        }
        borrowCapacity = maxBorrow(user);
        lowHFWarning = hf < 1.2e18 && hf != type(uint256).max;
        highUtilWarning = getUtilization() > 0.8e18;
    }

    function getSymbols() external view returns (string memory loanSymbol, string memory collSymbol) {
        try IERC20Metadata(address(loanToken)).symbol() returns (string memory s) {
            loanSymbol = s;
        } catch {
            loanSymbol = "?";
        }
        try IERC20Metadata(address(collateralToken)).symbol() returns (string memory s) {
            collSymbol = s;
        } catch {
            collSymbol = "?";
        }
    }

    function getMarketDetails()
        external
        view
        returns (
            address loan,
            address coll,
            string memory loanSym,
            string memory collSym,
            uint256 base,
            uint256 effective,
            bool eMode,
            uint256 rf
        )
    {
        loan = address(loanToken);
        coll = address(collateralToken);
        (loanSym, collSym) = this.getSymbols();
        base = baseLltv;
        effective = getEffectiveLLTV();
        eMode = eModeLltv > 0;
        rf = reserveFactor;
    }

    function availableUnderDebtCeiling() external view returns (uint256) {
        if (debtCeiling == 0) return type(uint256).max;
        uint256 b = totalBorrowAssets();
        return debtCeiling > b ? debtCeiling - b : 0;
    }

    function getPrice() external view returns (uint256) {
        return oracle.price();
    }

    function getBorrowCapacity(address user) external view returns (uint256) {
        return maxBorrow(user);
    }
}

