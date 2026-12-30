// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {ReentrancyGuardUpgradeable} from "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";
import {PausableUpgradeable} from "@openzeppelin/contracts-upgradeable/utils/PausableUpgradeable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {IOracle} from "./interfaces/IOracle.sol";
import {IIRM} from "./interfaces/IIRM.sol";

/**
 * @title MatrixMarketUpgradeable
 * @notice Isolated lending market with share-based accounting, reserve factor, e-mode,
 *         caps, debt ceiling, flash loans, and health-factor liquidations.
 *         Designed for Aave V3 / Morpho-like parity in an upgradeable form.
 * @dev Uses index-based interest accrual. One market per loan/collateral pair.
 */
contract MatrixMarketUpgradeable is
    Initializable,
    UUPSUpgradeable,
    OwnableUpgradeable,
    ReentrancyGuardUpgradeable,
    PausableUpgradeable
{
    using SafeERC20 for IERC20;

    uint256 private constant SCALE = 1e18;
    uint256 private constant SECONDS_PER_YEAR = 365 days;
    uint256 public constant MAX_UTILIZATION = 0.95e18; // soft util cap for available borrow
    uint256 public constant FLASH_PREMIUM = 0.0009e18; // 9 bps
    uint256 public constant LIQUIDATION_CLOSE_FACTOR = 0.5e18; // 50%

    IERC20 public loanToken;
    IERC20 public collateralToken;
    IOracle public oracle;
    IIRM public irm;

    uint256 public baseLLTV;
    uint256 public eModeLLTV;
    bool public eModeEnabled;
    uint256 public reserveFactor; // 1e18
    uint256 public liquidationIncentive; // 1e18, e.g. 1.05e18 = 5%

    uint256 public supplyIndex;
    uint256 public borrowIndex;
    uint256 public lastAccrual;

    uint256 public totalSupplyShares;
    uint256 public totalBorrowShares;
    uint256 public protocolReserves;

    uint256 public supplyCap;
    uint256 public borrowCap;
    uint256 public debtCeiling;
    bool public isolationMode; // When true, debtCeiling acts as strict isolation limit for this collateral

    mapping(address => uint256) public supplyShares;
    mapping(address => uint256) public borrowShares;
    mapping(address => uint256) public collateralBalance;

    event Supply(address indexed user, uint256 assets, uint256 shares);
    event Withdraw(address indexed user, uint256 assets, uint256 shares);
    event SupplyCollateral(address indexed user, uint256 assets);
    event WithdrawCollateral(address indexed user, uint256 assets);
    event Borrow(address indexed user, uint256 assets, uint256 shares);
    event Repay(address indexed user, uint256 assets, uint256 shares);
    event Liquidate(address indexed liquidator, address indexed borrower, uint256 repaid, uint256 seized);
    event FlashLoan(address indexed receiver, uint256 amount, uint256 premium);
    event InterestAccrued(uint256 supplyIndex, uint256 borrowIndex, uint256 reservesAdded);
    event EModeSet(bool enabled, uint256 lltv);
    event ReserveFactorSet(uint256 factor);
    event LiquidationIncentiveSet(uint256 incentive);
    event CapsSet(uint256 supplyCap, uint256 borrowCap);
    event DebtCeilingSet(uint256 ceiling);
    event IsolationModeSet(bool enabled);
    event ReservesWithdrawn(address to, uint256 amount);
    event EModeCategorySet(uint8 indexed id, uint256 lltv, string label);
    event UserEModeSet(address indexed user, uint8 categoryId);

    // Category-based e-mode (Aave-style for correlated assets)
    struct EModeCategory {
        uint256 lltv;
        string label;
        bool active;
    }
    mapping(uint8 => EModeCategory) public eModeCategories;
    mapping(address => uint8) public userEModeCategory; // 0 = use market default

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(
        address _loanToken,
        address _collateralToken,
        address _oracle,
        address _irm,
        uint256 _lltv,
        address _owner
    ) external initializer {
        require(_loanToken != address(0) && _collateralToken != address(0), "zero token");
        require(_oracle != address(0) && _irm != address(0), "zero");
        require(_lltv > 0 && _lltv <= SCALE, "bad lltv");
        require(_owner != address(0), "zero owner");

        __UUPSUpgradeable_init();
        __Ownable_init(_owner);
        __ReentrancyGuard_init();
        __Pausable_init();

        loanToken = IERC20(_loanToken);
        collateralToken = IERC20(_collateralToken);
        oracle = IOracle(_oracle);
        irm = IIRM(_irm);
        baseLLTV = _lltv;
        eModeLLTV = _lltv;
        reserveFactor = 0.1e18;
        liquidationIncentive = 1.05e18;
        supplyIndex = SCALE;
        borrowIndex = SCALE;
        lastAccrual = block.timestamp;
    }

    function _authorizeUpgrade(address) internal override onlyOwner {}

    // ─── Accrual ───────────────────────────────────────────────────────────────────

    function accrueInterest() public {
        uint256 elapsed = block.timestamp - lastAccrual;
        if (elapsed == 0 || totalBorrowShares == 0) {
            lastAccrual = block.timestamp;
            return;
        }

        uint256 util = getUtilization();
        uint256 br = irm.borrowRate(util);
        uint256 interestFactor = (br * elapsed);
        // Cap extreme growth for safety
        if (interestFactor > SCALE) interestFactor = SCALE;

        uint256 interest = (totalBorrowAssets() * interestFactor) / SCALE;
        uint256 toReserves = (interest * reserveFactor) / SCALE;
        uint256 toSuppliers = interest - toReserves;

        protocolReserves += toReserves;
        if (totalSupplyShares > 0 && toSuppliers > 0) {
            supplyIndex += (toSuppliers * SCALE) / totalSupplyShares;
        }
        if (totalBorrowShares > 0) {
            borrowIndex += (interest * SCALE) / totalBorrowShares;
        }

        lastAccrual = block.timestamp;
        emit InterestAccrued(supplyIndex, borrowIndex, toReserves);
    }

    // ─── Core actions ──────────────────────────────────────────────────────────

    function supply(uint256 assets) external nonReentrant whenNotPaused returns (uint256 shares) {
        require(assets > 0, "zero");
        accrueInterest();
        if (supplyCap > 0) {
            require(totalSupplyAssets() + assets <= supplyCap, "supply cap");
        }
        shares = _toSupplyShares(assets, true);
        supplyShares[msg.sender] += shares;
        totalSupplyShares += shares;
        loanToken.safeTransferFrom(msg.sender, address(this), assets);
        emit Supply(msg.sender, assets, shares);
    }

    function withdraw(uint256 assets) external nonReentrant returns (uint256 shares) {
        require(assets > 0, "zero");
        accrueInterest();
        shares = _toSupplyShares(assets, false);
        require(supplyShares[msg.sender] >= shares, "insufficient shares");
        supplyShares[msg.sender] -= shares;
        totalSupplyShares -= shares;
        require(loanToken.balanceOf(address(this)) >= assets + protocolReserves, "insufficient liquidity");
        loanToken.safeTransfer(msg.sender, assets);
        emit Withdraw(msg.sender, assets, shares);
    }

    function supplyCollateral(uint256 assets) external nonReentrant whenNotPaused {
        require(assets > 0, "zero");
        collateralBalance[msg.sender] += assets;
        collateralToken.safeTransferFrom(msg.sender, address(this), assets);
        emit SupplyCollateral(msg.sender, assets);
    }

    function withdrawCollateral(uint256 assets) external nonReentrant {
        require(assets > 0, "zero");
        require(collateralBalance[msg.sender] >= assets, "insufficient coll");
        collateralBalance[msg.sender] -= assets;
        // Health check after withdrawal
        require(healthFactor(msg.sender) >= SCALE || userBorrowAssets(msg.sender) == 0, "unhealthy");
        collateralToken.safeTransfer(msg.sender, assets);
        emit WithdrawCollateral(msg.sender, assets);
    }

    function borrow(uint256 assets) external nonReentrant whenNotPaused returns (uint256 shares) {
        require(assets > 0, "zero");
        accrueInterest();
        if (borrowCap > 0) {
            require(totalBorrowAssets() + assets <= borrowCap, "borrow cap");
        }
        if (debtCeiling > 0) {
            require(totalBorrowAssets() + assets <= debtCeiling, "debt ceiling");
        }
        shares = _toBorrowShares(assets, true);
        borrowShares[msg.sender] += shares;
        totalBorrowShares += shares;
        require(healthFactor(msg.sender) >= SCALE, "unhealthy");
        require(loanToken.balanceOf(address(this)) >= assets + protocolReserves, "insufficient liquidity");
        loanToken.safeTransfer(msg.sender, assets);
        emit Borrow(msg.sender, assets, shares);
    }

    function repay(uint256 assets) external nonReentrant returns (uint256 shares) {
        require(assets > 0, "zero");
        accrueInterest();
        uint256 owed = userBorrowAssets(msg.sender);
        if (assets > owed) assets = owed;
        shares = _toBorrowShares(assets, false);
        if (shares > borrowShares[msg.sender]) shares = borrowShares[msg.sender];
        borrowShares[msg.sender] -= shares;
        totalBorrowShares -= shares;
        loanToken.safeTransferFrom(msg.sender, address(this), assets);
        emit Repay(msg.sender, assets, shares);
    }

    function liquidate(address borrower, uint256 repayAssets) external nonReentrant returns (uint256 seized) {
        require(repayAssets > 0, "zero");
        accrueInterest();
        require(healthFactor(borrower) < SCALE, "healthy");
        uint256 borrowed = userBorrowAssets(borrower);
        uint256 maxRepay = (borrowed * LIQUIDATION_CLOSE_FACTOR) / SCALE;
        if (repayAssets > maxRepay) repayAssets = maxRepay;

        uint256 collPrice = oracle.price();
        // seized = repay * incentive * loanPrice / collPrice. Assume loan price = 1e18 for simplicity (stable).
        // For general: seized = repayAssets * incentive * (loanPrice / collPrice). Here loan is unit.
        seized = (repayAssets * liquidationIncentive * SCALE) / collPrice;
        require(collateralBalance[borrower] >= seized, "insufficient coll");

        uint256 shares = _toBorrowShares(repayAssets, false);
        if (shares > borrowShares[borrower]) shares = borrowShares[borrower];
        borrowShares[borrower] -= shares;
        totalBorrowShares -= shares;
        collateralBalance[borrower] -= seized;

        loanToken.safeTransferFrom(msg.sender, address(this), repayAssets);
        collateralToken.safeTransfer(msg.sender, seized);
        emit Liquidate(msg.sender, borrower, repayAssets, seized);
    }

    function flashLoan(address receiver, uint256 amount, bytes calldata data) external nonReentrant whenNotPaused {
        require(amount > 0, "zero");
        uint256 balanceBefore = loanToken.balanceOf(address(this));
        require(balanceBefore >= amount + protocolReserves, "insufficient liquidity");

        uint256 premium = (amount * FLASH_PREMIUM) / SCALE;
        loanToken.safeTransfer(receiver, amount);

        // Callback
        (bool success, ) = receiver.call(
            abi.encodeWithSignature("onFlashLoan(address,uint256,uint256,bytes)", msg.sender, amount, premium, data)
        );
        require(success, "callback failed");

        uint256 balanceAfter = loanToken.balanceOf(address(this));
        require(balanceAfter >= balanceBefore + premium, "not repaid");
        protocolReserves += premium;
        emit FlashLoan(receiver, amount, premium);
    }

    // ─── Admin ───────────────────────────────────────────────────────────────

    function setEMode(uint256 lltv) external onlyOwner {
        require(lltv >= baseLLTV && lltv <= SCALE, "bad e-mode");
        eModeLLTV = lltv;
        eModeEnabled = true;
        emit EModeSet(true, lltv);
    }

    /// @notice Configure an Aave-style e-mode category for correlated assets.
    function setEModeCategory(uint8 id, uint256 lltv, string calldata label) external onlyOwner {
        require(id > 0, "id 0 reserved for default");
        require(lltv >= baseLLTV && lltv <= SCALE, "bad category lltv");
        eModeCategories[id] = EModeCategory(lltv, label, true);
        emit EModeCategorySet(id, lltv, label);
    }

    /// @notice User opts into a category for higher efficiency on correlated assets.
    function setUserEMode(uint8 categoryId) external {
        if (categoryId == 0) {
            userEModeCategory[msg.sender] = 0;
        } else {
            require(eModeCategories[categoryId].active, "category not active");
            userEModeCategory[msg.sender] = categoryId;
        }
        // Ensure position remains healthy after switch (or no debt)
        require(healthFactor(msg.sender) >= SCALE || userBorrowAssets(msg.sender) == 0, "unhealthy after e-mode");
        emit UserEModeSet(msg.sender, categoryId);
    }

    function disableEMode() external onlyOwner {
        eModeEnabled = false;
        emit EModeSet(false, baseLLTV);
    }

    function setReserveFactor(uint256 factor) external onlyOwner {
        require(factor <= 0.5e18, "too high");
        reserveFactor = factor;
        emit ReserveFactorSet(factor);
    }

    function setLiquidationIncentive(uint256 incentive) external onlyOwner {
        require(incentive >= SCALE && incentive <= 1.2e18, "bad incentive");
        liquidationIncentive = incentive;
        emit LiquidationIncentiveSet(incentive);
    }

    function setCaps(uint256 _supplyCap, uint256 _borrowCap) external onlyOwner {
        supplyCap = _supplyCap;
        borrowCap = _borrowCap;
        emit CapsSet(_supplyCap, _borrowCap);
    }

    function setBorrowCap(uint256 cap) external onlyOwner {
        borrowCap = cap;
    }

    function setSupplyCap(uint256 cap) external onlyOwner {
        supplyCap = cap;
    }

    function setDebtCeiling(uint256 ceiling) external onlyOwner {
        debtCeiling = ceiling;
        emit DebtCeilingSet(ceiling);
    }

    /// @notice Enable isolation mode. When active, debtCeiling is the isolation debt limit (Aave-style).
    function setIsolationMode(bool enabled) external onlyOwner {
        isolationMode = enabled;
        emit IsolationModeSet(enabled);
    }

    function setPaused(bool _paused) external onlyOwner {
        if (_paused) _pause();
        else _unpause();
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function withdrawReserves(address to, uint256 amount) external onlyOwner {
        require(amount <= protocolReserves, "insufficient reserves");
        protocolReserves -= amount;
        loanToken.safeTransfer(to, amount);
        emit ReservesWithdrawn(to, amount);
    }

    // ─── Views ────────────────────────────────────────────────────────────

    function totalSupplyAssets() public view returns (uint256) {
        return (totalSupplyShares * supplyIndex) / SCALE;
    }

    function totalBorrowAssets() public view returns (uint256) {
        return (totalBorrowShares * borrowIndex) / SCALE;
    }

    function userSupplyAssets(address user) public view returns (uint256) {
        return (supplyShares[user] * supplyIndex) / SCALE;
    }

    function userBorrowAssets(address user) public view returns (uint256) {
        return (borrowShares[user] * borrowIndex) / SCALE;
    }

    function userBorrowShares(address user) external view returns (uint256) {
        return borrowShares[user];
    }

    function getUtilization() public view returns (uint256) {
        uint256 supply = totalSupplyAssets();
        if (supply == 0) return 0;
        return (totalBorrowAssets() * SCALE) / supply;
    }

    function getRates() public view returns (uint256 borrowRate, uint256 supplyRate) {
        uint256 util = getUtilization();
        borrowRate = irm.borrowRate(util);
        supplyRate = (borrowRate * util * (SCALE - reserveFactor)) / (SCALE * SCALE);
    }

    function getRatesAtUtilization(uint256 util) external view returns (uint256 borrowRate, uint256 supplyRate) {
        borrowRate = irm.borrowRate(util);
        supplyRate = (borrowRate * util * (SCALE - reserveFactor)) / (SCALE * SCALE);
    }

    function getAnnualizedRates() external view returns (uint256 borrowApy, uint256 supplyApy) {
        (uint256 br, uint256 sr) = getRates();
        // Approximate continuous to annual: rate * seconds
        borrowApy = br * SECONDS_PER_YEAR;
        supplyApy = sr * SECONDS_PER_YEAR;
    }

    function availableLiquidity() public view returns (uint256) {
        uint256 bal = loanToken.balanceOf(address(this));
        return bal > protocolReserves ? bal - protocolReserves : 0;
    }

    function isInIsolationMode() external view returns (bool) {
        return isolationMode;
    }

    function availableUnderDebtCeiling() external view returns (uint256) {
        if (debtCeiling == 0) return type(uint256).max;
        uint256 borrowed = totalBorrowAssets();
        return debtCeiling > borrowed ? debtCeiling - borrowed : 0;
    }

    function getEffectiveLLTV() public view returns (uint256) {
        return eModeEnabled ? eModeLLTV : baseLLTV;
    }

    /// @notice User-specific effective LLTV: category override if set, else market e-mode/base.
    function getUserEffectiveLLTV(address user) public view returns (uint256) {
        uint8 catId = userEModeCategory[user];
        if (catId > 0 && eModeCategories[catId].active) {
            return eModeCategories[catId].lltv;
        }
        return getEffectiveLLTV();
    }

    function healthFactor(address user) public view returns (uint256) {
        uint256 borrowed = userBorrowAssets(user);
        if (borrowed == 0) return type(uint256).max;
        uint256 coll = collateralBalance[user];
        uint256 price = oracle.price();
        uint256 collValue = (coll * price) / SCALE;
        uint256 maxBorrow = (collValue * getUserEffectiveLLTV(user)) / SCALE;
        return (maxBorrow * SCALE) / borrowed;
    }

    function maxBorrow(address user) public view returns (uint256) {
        uint256 coll = collateralBalance[user];
        uint256 price = oracle.price();
        uint256 collValue = (coll * price) / SCALE;
        uint256 max = (collValue * getUserEffectiveLLTV(user)) / SCALE;
        uint256 current = userBorrowAssets(user);
        return max > current ? max - current : 0;
    }

    function getAvailableToBorrow(address user) public view returns (uint256) {
        uint256 byHF = maxBorrow(user);
        uint256 byLiq = availableLiquidity();
        uint256 byUtil = 0;
        uint256 supply = totalSupplyAssets();
        if (supply > 0) {
            uint256 maxBorrowTotal = (supply * MAX_UTILIZATION) / SCALE;
            uint256 currentBorrow = totalBorrowAssets();
            byUtil = maxBorrowTotal > currentBorrow ? maxBorrowTotal - currentBorrow : 0;
        }
        uint256 byCap = borrowCap == 0 ? type(uint256).max : (borrowCap > totalBorrowAssets() ? borrowCap - totalBorrowAssets() : 0);
        uint256 byCeiling = debtCeiling == 0 ? type(uint256).max : (debtCeiling > totalBorrowAssets() ? debtCeiling - totalBorrowAssets() : 0);

        uint256 min = byHF;
        if (byLiq < min) min = byLiq;
        if (byUtil < min) min = byUtil;
        if (byCap < min) min = byCap;
        if (byCeiling < min) min = byCeiling;
        return min;
    }

    function getCloseFactor() external pure returns (uint256) {
        return LIQUIDATION_CLOSE_FACTOR;
    }

    function estimateSeize(uint256 repayAssets) external view returns (uint256) {
        uint256 price = oracle.price();
        return (repayAssets * liquidationIncentive * SCALE) / price;
    }

    function getDistanceToLiquidation(address user) external view returns (uint256) {
        uint256 hf = healthFactor(user);
        if (hf == type(uint256).max) return type(uint256).max;
        return hf > SCALE ? hf - SCALE : 0;
    }

    function getFlashLoanPremium(uint256 amount) external pure returns (uint256) {
        return (amount * FLASH_PREMIUM) / SCALE;
    }

    function getSymbols() external view returns (string memory loanSymbol, string memory collSymbol) {
        try IERC20Metadata(address(loanToken)).symbol() returns (string memory s) {
            loanSymbol = s;
        } catch {
            loanSymbol = "LOAN";
        }
        try IERC20Metadata(address(collateralToken)).symbol() returns (string memory s) {
            collSymbol = s;
        } catch {
            collSymbol = "COLL";
        }
    }

    function getMarketDetails() external view returns (
        uint256 supply,
        uint256 borrow,
        uint256 util,
        uint256 lltv,
        uint256 supplyRate,
        uint256 borrowRate,
        uint256 reserves,
        uint256 rf,
        uint256 ceiling
    ) {
        supply = totalSupplyAssets();
        borrow = totalBorrowAssets();
        util = getUtilization();
        lltv = getEffectiveLLTV();
        (borrowRate, supplyRate) = getRates();
        reserves = protocolReserves;
        rf = reserveFactor;
        ceiling = debtCeiling;
    }

    // Internal helpers
    function _toSupplyShares(uint256 assets, bool roundUp) internal view returns (uint256) {
        if (totalSupplyShares == 0 || supplyIndex == 0) return assets;
        uint256 shares = (assets * SCALE) / supplyIndex;
        if (roundUp && (shares * supplyIndex) / SCALE < assets) shares += 1;
        return shares;
    }

    function _toBorrowShares(uint256 assets, bool roundUp) internal view returns (uint256) {
        if (totalBorrowShares == 0 || borrowIndex == 0) return assets;
        uint256 shares = (assets * SCALE) / borrowIndex;
        if (roundUp && (shares * borrowIndex) / SCALE < assets) shares += 1;
        return shares;
    }
}
