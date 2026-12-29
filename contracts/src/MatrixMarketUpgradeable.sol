// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts/proxy/utils/UUPSUpgradeable.sol";
import "./interfaces/IIRM.sol";

/**
 * @title MatrixMarketUpgradeable
 * @notice Isolated lending market with index-based interest accrual (Aave/Morpho-style),
 * configurable reserve factor, e-mode for correlated assets, caps, debt ceiling,
 * flash loans (9 bps), variable close factor, and comprehensive risk views.
 * Designed for UUPS proxies (initialize) and direct testing (new + initialize).
 * Storage layout is fixed for upgrade safety. Inherits UUPSUpgradeable for proxy upgrades.
 */
contract MatrixMarketUpgradeable is Ownable, ReentrancyGuard, UUPSUpgradeable {
    using SafeERC20 for IERC20;

    uint256 public constant PRECISION = 1e18;
    uint256 public constant UTILIZATION_CAP = 0.95e18;
    uint256 public constant FLASH_PREMIUM_BPS = 9; // 9 bps
    uint256 public constant CLOSE_FACTOR_NORMAL = 0.5e18;
    uint256 public constant CLOSE_FACTOR_SEVERE = 1e18;
    uint256 public constant HF_SEVERE_THRESHOLD = 0.95e18;

    // Immutable-like (set in initialize)
    address public loanToken;
    address public collateralToken;
    address public oracle;
    address public irm;
    uint256 public baseLLTV;

    // Indices (1e18 precision for simplicity)
    uint256 public supplyIndex = 1e18;
    uint256 public borrowIndex = 1e18;
    uint256 public lastUpdate;

    // Shares
    uint256 public totalSupplyShares;
    uint256 public totalBorrowShares;
    mapping(address => uint256) public userSupplyShares;
    mapping(address => uint256) public userBorrowShares;
    mapping(address => uint256) public collateralBalance;

    // Protocol
    uint256 public reserveFactor = 0.1e18; // 10%
    uint256 public protocolReserves;
    uint256 public supplyCap;
    uint256 public borrowCap;
    uint256 public debtCeiling;
    uint256 public liquidationIncentive = 1.05e18; // 5% default

    // E-mode
    uint256 public eModeLLTV;
    bool public eModeEnabled;

    bool public paused;

    event Supply(address indexed user, uint256 assets, uint256 shares);
    event Withdraw(address indexed user, uint256 assets, uint256 shares);
    event SupplyCollateral(address indexed user, uint256 amount);
    event WithdrawCollateral(address indexed user, uint256 amount);
    event Borrow(address indexed user, uint256 assets, uint256 shares);
    event Repay(address indexed user, uint256 assets, uint256 shares);
    event Liquidate(address indexed liquidator, address indexed borrower, uint256 repayAssets, uint256 seized);
    event AccrueInterest(uint256 interest, uint256 toReserves);
    event FlashLoan(address indexed receiver, uint256 amount, uint256 premium);
    event EModeSet(uint256 lltv);
    event ReserveFactorSet(uint256 factor);
    event ReservesWithdrawn(address indexed to, uint256 amount);

    constructor() Ownable(msg.sender) {}

    function initialize(
        address _loanToken,
        address _collateralToken,
        address _oracle,
        address _irm,
        uint256 _lltv,
        address _owner
    ) external {
        require(loanToken == address(0), "already initialized");
        require(_lltv > 0 && _lltv <= 0.95e18, "bad lltv");
        loanToken = _loanToken;
        collateralToken = _collateralToken;
        oracle = _oracle;
        irm = _irm;
        baseLLTV = _lltv;
        lastUpdate = block.timestamp;
        _transferOwnership(_owner);
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyOwner {}

    // --- Admin ---
    function setReserveFactor(uint256 _rf) external onlyOwner {
        require(_rf <= 0.5e18, "too high");
        reserveFactor = _rf;
        emit ReserveFactorSet(_rf);
    }

    function setCaps(uint256 _supplyCap, uint256 _borrowCap) external onlyOwner {
        supplyCap = _supplyCap;
        borrowCap = _borrowCap;
    }

    function setDebtCeiling(uint256 _ceiling) external onlyOwner {
        debtCeiling = _ceiling;
    }

    function setEMode(uint256 _lltv) external onlyOwner {
        if (_lltv == 0) {
            eModeEnabled = false;
            eModeLLTV = 0;
        } else {
            require(_lltv > baseLLTV && _lltv <= 0.95e18, "bad e-mode lltv");
            eModeEnabled = true;
            eModeLLTV = _lltv;
        }
        emit EModeSet(_lltv);
    }

    function setLiquidationIncentive(uint256 _incentive) external onlyOwner {
        require(_incentive >= 1e18 && _incentive <= 1.15e18, "bad incentive");
        liquidationIncentive = _incentive;
    }

    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
    }

    function withdrawReserves(address to, uint256 amount) external onlyOwner {
        require(amount <= protocolReserves, "exceeds reserves");
        protocolReserves -= amount;
        IERC20(loanToken).safeTransfer(to, amount);
        emit ReservesWithdrawn(to, amount);
    }

    function getEffectiveLLTV() public view returns (uint256) {
        return eModeEnabled ? eModeLLTV : baseLLTV;
    }

    // --- Interest ---
    function accrueInterest() public {
        uint256 dt = block.timestamp - lastUpdate;
        if (dt == 0) return;

        uint256 totalBorrow = totalBorrowAssets();
        if (totalBorrow > 0) {
            uint256 util = getUtilization();
            uint256 rate = IIRM(irm).borrowRate(util);
            uint256 interest = (totalBorrow * rate * dt) / PRECISION;

            uint256 toReserves = (interest * reserveFactor) / PRECISION;
            uint256 toSuppliers = interest - toReserves;

            if (totalSupplyShares > 0 && toSuppliers > 0) {
                supplyIndex += (toSuppliers * PRECISION) / totalSupplyShares;
            }
            if (totalBorrowShares > 0) {
                borrowIndex += (interest * PRECISION) / totalBorrowShares;
            }
            protocolReserves += toReserves;
            emit AccrueInterest(interest, toReserves);
        }
        lastUpdate = block.timestamp;
    }

    function totalSupplyAssets() public view returns (uint256) {
        return (totalSupplyShares * supplyIndex) / PRECISION;
    }

    function totalBorrowAssets() public view returns (uint256) {
        return (totalBorrowShares * borrowIndex) / PRECISION;
    }

    function getUtilization() public view returns (uint256) {
        uint256 supply = totalSupplyAssets();
        if (supply == 0) return 0;
        return (totalBorrowAssets() * PRECISION) / supply;
    }

    // --- Core actions ---
    function supply(uint256 assets) external nonReentrant {
        require(!paused, "paused");
        require(assets > 0, "zero");
        accrueInterest();
        uint256 shares = (assets * PRECISION) / supplyIndex;
        if (supplyCap > 0) {
            require(totalSupplyAssets() + assets <= supplyCap, "supply cap");
        }
        totalSupplyShares += shares;
        userSupplyShares[msg.sender] += shares;
        IERC20(loanToken).safeTransferFrom(msg.sender, address(this), assets);
        emit Supply(msg.sender, assets, shares);
    }

    function withdraw(uint256 assets) external nonReentrant {
        require(!paused, "paused");
        accrueInterest();
        uint256 shares = (assets * PRECISION) / supplyIndex;
        require(userSupplyShares[msg.sender] >= shares, "insufficient shares");
        totalSupplyShares -= shares;
        userSupplyShares[msg.sender] -= shares;
        IERC20(loanToken).safeTransfer(msg.sender, assets);
        emit Withdraw(msg.sender, assets, shares);
    }

    function supplyCollateral(uint256 amount) external nonReentrant {
        require(!paused, "paused");
        require(amount > 0, "zero");
        collateralBalance[msg.sender] += amount;
        IERC20(collateralToken).safeTransferFrom(msg.sender, address(this), amount);
        emit SupplyCollateral(msg.sender, amount);
    }

    function withdrawCollateral(uint256 amount) external nonReentrant {
        require(!paused, "paused");
        require(collateralBalance[msg.sender] >= amount, "insufficient coll");
        collateralBalance[msg.sender] -= amount;
        // Health check after
        require(healthFactor(msg.sender) >= PRECISION, "unhealthy");
        IERC20(collateralToken).safeTransfer(msg.sender, amount);
        emit WithdrawCollateral(msg.sender, amount);
    }

    function borrow(uint256 assets) external nonReentrant {
        require(!paused, "paused");
        require(assets > 0, "zero");
        accrueInterest();
        uint256 shares = (assets * PRECISION) / borrowIndex;
        if (borrowCap > 0) {
            require(totalBorrowAssets() + assets <= borrowCap, "borrow cap");
        }
        if (debtCeiling > 0) {
            require(totalBorrowAssets() + assets <= debtCeiling, "debt ceiling");
        }
        uint256 newUtil = ((totalBorrowAssets() + assets) * PRECISION) / totalSupplyAssets();
        require(newUtil <= UTILIZATION_CAP, "utilization cap");

        totalBorrowShares += shares;
        userBorrowShares[msg.sender] += shares;
        require(healthFactor(msg.sender) >= PRECISION, "unhealthy");
        IERC20(loanToken).safeTransfer(msg.sender, assets);
        emit Borrow(msg.sender, assets, shares);
    }

    function repay(uint256 assets) external nonReentrant {
        require(!paused, "paused");
        accrueInterest();
        uint256 userDebt = userBorrowAssets(msg.sender);
        if (assets > userDebt) assets = userDebt;
        uint256 shares = (assets * PRECISION) / borrowIndex;
        totalBorrowShares -= shares;
        userBorrowShares[msg.sender] -= shares;
        IERC20(loanToken).safeTransferFrom(msg.sender, address(this), assets);
        emit Repay(msg.sender, assets, shares);
    }

    function liquidate(address borrower, uint256 repayAssets) external nonReentrant {
        require(!paused, "paused");
        accrueInterest();
        require(healthFactor(borrower) < PRECISION, "healthy");

        uint256 closeFactor = getCloseFactor(borrower);
        uint256 maxRepay = (userBorrowAssets(borrower) * closeFactor) / PRECISION;
        if (repayAssets > maxRepay) repayAssets = maxRepay;

        uint256 seized = estimateSeize(borrower, repayAssets);
        require(collateralBalance[borrower] >= seized, "insufficient coll");

        // Repay debt
        uint256 shares = (repayAssets * PRECISION) / borrowIndex;
        totalBorrowShares -= shares;
        userBorrowShares[borrower] -= shares;
        IERC20(loanToken).safeTransferFrom(msg.sender, address(this), repayAssets);

        // Seize collateral
        collateralBalance[borrower] -= seized;
        IERC20(collateralToken).safeTransfer(msg.sender, seized);

        emit Liquidate(msg.sender, borrower, repayAssets, seized);
    }

    // --- Views ---
    function userSupplyAssets(address user) public view returns (uint256) {
        return (userSupplyShares[user] * supplyIndex) / PRECISION;
    }

    function userBorrowAssets(address user) public view returns (uint256) {
        return (userBorrowShares[user] * borrowIndex) / PRECISION;
    }

    function getPrice() public view returns (uint256) {
        // MockOracle or DualOracle style
        (bool ok, bytes memory data) = oracle.staticcall(abi.encodeWithSignature("price()"));
        if (ok && data.length >= 32) return abi.decode(data, (uint256));
        return 1e18;
    }

    function healthFactor(address user) public view returns (uint256) {
        uint256 debt = userBorrowAssets(user);
        if (debt == 0) return type(uint256).max;
        uint256 collValue = (collateralBalance[user] * getPrice()) / PRECISION;
        uint256 maxDebt = (collValue * getEffectiveLLTV()) / PRECISION;
        return (maxDebt * PRECISION) / debt;
    }

    function maxBorrow(address user) public view returns (uint256) {
        uint256 collValue = (collateralBalance[user] * getPrice()) / PRECISION;
        uint256 maxDebt = (collValue * getEffectiveLLTV()) / PRECISION;
        uint256 current = userBorrowAssets(user);
        return maxDebt > current ? maxDebt - current : 0;
    }

    function getCloseFactor(address user) public view returns (uint256) {
        uint256 hf = healthFactor(user);
        if (hf == type(uint256).max) return 0;
        return hf < HF_SEVERE_THRESHOLD ? CLOSE_FACTOR_SEVERE : CLOSE_FACTOR_NORMAL;
    }

    function estimateSeize(address borrower, uint256 repayAssets) public view returns (uint256) {
        uint256 price = getPrice();
        // seized = repay * incentive / price (simplified, assuming same decimals)
        return (repayAssets * liquidationIncentive * PRECISION) / (price * PRECISION);
    }

    function getDistanceToLiquidation(address user) public view returns (uint256) {
        uint256 debt = userBorrowAssets(user);
        if (debt == 0) return type(uint256).max;
        uint256 coll = collateralBalance[user];
        if (coll == 0) return 0;
        uint256 liqPrice = (debt * PRECISION * PRECISION) / (coll * getEffectiveLLTV());
        uint256 currentPrice = getPrice();
        if (currentPrice <= liqPrice) return 0;
        return ((currentPrice - liqPrice) * PRECISION) / currentPrice;
    }

    function getLiquidationPrice(address user) public view returns (uint256) {
        uint256 debt = userBorrowAssets(user);
        uint256 coll = collateralBalance[user];
        if (debt == 0 || coll == 0) return 0;
        return (debt * PRECISION * PRECISION) / (coll * getEffectiveLLTV());
    }

    function getCurrentLTV(address user) public view returns (uint256) {
        uint256 debt = userBorrowAssets(user);
        uint256 collValue = (collateralBalance[user] * getPrice()) / PRECISION;
        if (collValue == 0) return 0;
        return (debt * PRECISION) / collValue;
    }

    function getBorrowCapacity(address user) public view returns (uint256) {
        return maxBorrow(user);
    }

    function getRates() public view returns (uint256 borrowRatePerSecond, uint256 supplyRatePerSecond) {
        uint256 util = getUtilization();
        borrowRatePerSecond = IIRM(irm).borrowRate(util);
        supplyRatePerSecond = (borrowRatePerSecond * util * (PRECISION - reserveFactor)) / (PRECISION * PRECISION);
    }

    function getRatesAtUtilization(uint256 util) public view returns (uint256, uint256) {
        uint256 br = IIRM(irm).borrowRate(util);
        uint256 sr = (br * util * (PRECISION - reserveFactor)) / (PRECISION * PRECISION);
        return (br, sr);
    }

    function getAnnualizedRates() public view returns (uint256 borrowAPY, uint256 supplyAPY) {
        (uint256 br, uint256 sr) = getRates();
        borrowAPY = br * 365 days;
        supplyAPY = sr * 365 days;
    }

    function getMarketSnapshot() public view returns (
        uint256 supplyAssets,
        uint256 borrowAssets,
        uint256 util,
        uint256 availLiq,
        uint256 borrowRate,
        uint256 supplyRate,
        uint256 price,
        uint256 supplyCap_,
        uint256 borrowCap_
    ) {
        supplyAssets = totalSupplyAssets();
        borrowAssets = totalBorrowAssets();
        util = getUtilization();
        availLiq = IERC20(loanToken).balanceOf(address(this));
        (borrowRate, supplyRate) = getRates();
        price = getPrice();
        supplyCap_ = supplyCap;
        borrowCap_ = borrowCap;
    }

    function availableUnderCaps() public view returns (uint256 supplyRemaining, uint256 borrowRemaining) {
        uint256 supply = totalSupplyAssets();
        uint256 borrow = totalBorrowAssets();
        supplyRemaining = supplyCap == 0 ? type(uint256).max : (supplyCap > supply ? supplyCap - supply : 0);
        borrowRemaining = borrowCap == 0 ? type(uint256).max : (borrowCap > borrow ? borrowCap - borrow : 0);
    }

    function availableUnderDebtCeiling() public view returns (uint256) {
        if (debtCeiling == 0) return type(uint256).max;
        uint256 borrow = totalBorrowAssets();
        return debtCeiling > borrow ? debtCeiling - borrow : 0;
    }

    function availableLiquidity() public view returns (uint256) {
        return IERC20(loanToken).balanceOf(address(this));
    }

    function getAccruedUserPosition(address user) public view returns (
        uint256 supplied,
        uint256 borrowed,
        uint256 collateral,
        uint256 hf,
        uint256 maxBorrow_
    ) {
        supplied = userSupplyAssets(user);
        borrowed = userBorrowAssets(user);
        collateral = collateralBalance[user];
        hf = healthFactor(user);
        maxBorrow_ = maxBorrow(user);
    }

    function getUserPosition(address user) external view returns (uint256, uint256, uint256, uint256, uint256) {
        return getAccruedUserPosition(user);
    }

    function getRiskIndicators(address user) public view returns (
        uint256 hf,
        uint256 currentLTV,
        uint256 liqPrice,
        uint256 borrowCapacity,
        bool lowHFWarning,
        bool highUtilWarning
    ) {
        hf = healthFactor(user);
        currentLTV = getCurrentLTV(user);
        liqPrice = getLiquidationPrice(user);
        borrowCapacity = maxBorrow(user);
        lowHFWarning = hf < 1.2e18 && hf != type(uint256).max;
        highUtilWarning = getUtilization() > 0.8e18;
    }


    function getSymbols() public view returns (string memory loanSymbol, string memory collSymbol) {
        try IERC20Metadata(loanToken).symbol() returns (string memory s) {
            loanSymbol = s;
        } catch {
            loanSymbol = "UNKNOWN";
        }
        try IERC20Metadata(collateralToken).symbol() returns (string memory s) {
            collSymbol = s;
        } catch {
            collSymbol = "UNKNOWN";
        }
    }

    function getMarketDetails() public view returns (
        address loan,
        address coll,
        string memory loanSym,
        string memory collSym,
        uint256 baseLltv,
        uint256 effectiveLltv,
        bool eMode,
        uint256 rf
    ) {
        loan = loanToken;
        coll = collateralToken;
        (loanSym, collSym) = getSymbols();
        baseLltv = baseLLTV;
        effectiveLltv = getEffectiveLLTV();
        eMode = eModeEnabled;
        rf = reserveFactor;
    }

    function getFlashLoanPremium(uint256 amount) public pure returns (uint256) {
        return (amount * FLASH_PREMIUM_BPS) / 10000;
    }

    function flashLoan(address receiver, uint256 amount, bytes calldata params) external nonReentrant {
        require(!paused, "paused");
        uint256 premium = getFlashLoanPremium(amount);
        uint256 balanceBefore = IERC20(loanToken).balanceOf(address(this));
        IERC20(loanToken).safeTransfer(receiver, amount);
        // Simple callback
        (bool success, ) = receiver.call(abi.encodeWithSignature("onFlashLoan(address,uint256,uint256,bytes)", msg.sender, amount, premium, params));
        require(success, "flash failed");
        uint256 repay = amount + premium;
        IERC20(loanToken).safeTransferFrom(receiver, address(this), repay);
        uint256 balanceAfter = IERC20(loanToken).balanceOf(address(this));
        require(balanceAfter >= balanceBefore + premium, "premium not received");
        protocolReserves += premium;
        emit FlashLoan(receiver, amount, premium);
    }
}
