// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {PausableUpgradeable} from "@openzeppelin/contracts-upgradeable/utils/PausableUpgradeable.sol";
import {ReentrancyGuardUpgradeable} from "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./interfaces/IIRM.sol";
import "./interfaces/IOracle.sol";

/**
 * @title MatrixMarketUpgradeable
 * @notice UUPS upgradeable isolated lending market with index-based interest accrual,
 * health-factor checks, utilization cap, supply/borrow caps, reserve factor, and variable close factor.
 * Patterns inspired by Aave V3. Storage layout is carefully managed for future upgrades.
 * Includes Aave-style simple flash loans (9 bps premium to protocol reserves).
 */
contract MatrixMarketUpgradeable is
    Initializable,
    OwnableUpgradeable,
    PausableUpgradeable,
    ReentrancyGuardUpgradeable,
    UUPSUpgradeable
{
    using SafeERC20 for IERC20;

    IERC20 public loanToken;
    IERC20 public collateralToken;
    address public oracle;
    address public irm;
    uint256 public lltv;

    uint256 public totalSupplyAssets;
    uint256 public totalBorrowAssets;
    uint256 public lastUpdate;

    uint256 public supplyIndex;
    uint256 public borrowIndex;

    uint256 public supplyCap;   // 0 = unlimited
    uint256 public borrowCap;   // 0 = unlimited
    uint256 public reserveFactor; // e.g. 0.1e18 = 10%

    mapping(address => uint256) public userSupplyAssets;
    mapping(address => uint256) public userBorrowAssets;
    mapping(address => uint256) public collateralBalance;
    mapping(address => uint256) public userSupplyIndex;
    mapping(address => uint256) public userBorrowIndex;

    uint256 public constant LIQUIDATION_INCENTIVE = 1.05e18;
    uint256 public constant CLOSE_FACTOR = 0.5e18;
    uint256 public constant FULL_CLOSE_HF = 0.95e18;
    uint256 public constant MAX_UTILIZATION = 0.95e18;
    uint256 public constant FLASH_LOAN_PREMIUM = 0.0009e18; // 9 bps

    interface IFlashLoanReceiver {
        function executeOperation(
            address asset,
            uint256 amount,
            uint256 premium,
            address initiator,
            bytes calldata params
        ) external returns (bool);
    }

    event Supply(address indexed user, uint256 assets);
    event Withdraw(address indexed user, uint256 assets);
    event Borrow(address indexed user, uint256 assets);
    event Repay(address indexed user, uint256 assets);
    event CollateralSupplied(address indexed user, uint256 amount);
    event CollateralWithdrawn(address indexed user, uint256 amount);
    event Liquidate(address indexed liquidator, address indexed borrower, uint256 repaid, uint256 seized);
    event InterestAccrued(uint256 interest, uint256 newSupplyIndex, uint256 newBorrowIndex);
    event CapsUpdated(uint256 supplyCap, uint256 borrowCap);
    event ReserveFactorUpdated(uint256 reserveFactor);
    event Upgraded(address indexed implementation);
    event FlashLoan(address indexed receiver, address indexed initiator, uint256 amount, uint256 premium);
    event ReservesUpdated(uint256 newReserves);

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
        require(_lltv <= 0.95e18, "lltv too high");
        __Ownable_init(_owner);
        __Pausable_init();
        __ReentrancyGuard_init();
        __UUPSUpgradeable_init();

        loanToken = IERC20(_loanToken);
        collateralToken = IERC20(_collateralToken);
        oracle = _oracle;
        irm = _irm;
        lltv = _lltv;
        lastUpdate = block.timestamp;
        supplyIndex = 1e18;
        borrowIndex = 1e18;
        reserveFactor = 0.1e18; // default 10%
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyOwner {
        emit Upgraded(newImplementation);
    }

    function accrueInterest() external {
        _accrueInterest();
    }

    function _accrueInterest() internal {
        if (block.timestamp == lastUpdate || totalSupplyAssets == 0) {
            lastUpdate = block.timestamp;
            return;
        }
        uint256 util = (totalBorrowAssets * 1e18) / totalSupplyAssets;
        if (util > MAX_UTILIZATION) util = MAX_UTILIZATION;
        uint256 rate = IIRM(irm).borrowRate(util);
        uint256 interest = (totalBorrowAssets * rate * (block.timestamp - lastUpdate)) / 1e18;

        if (interest > 0) {
            uint256 toSuppliers = (interest * (1e18 - reserveFactor)) / 1e18;
            uint256 toReserves = interest - toSuppliers;
            totalBorrowAssets += interest;
            totalSupplyAssets += toSuppliers;
            protocolReserves += toReserves;
            borrowIndex = (borrowIndex * totalBorrowAssets) / (totalBorrowAssets - interest);
            if (totalSupplyAssets > toSuppliers) {
                supplyIndex = (supplyIndex * totalSupplyAssets) / (totalSupplyAssets - toSuppliers);
            }
            emit InterestAccrued(interest, supplyIndex, borrowIndex);
            if (toReserves > 0) emit ReservesUpdated(protocolReserves);
        }
        lastUpdate = block.timestamp;
    }

    function _updateUserIndexes(address user) internal {
        if (userSupplyIndex[user] == 0) userSupplyIndex[user] = supplyIndex;
        if (userBorrowIndex[user] == 0) userBorrowIndex[user] = borrowIndex;

        if (userSupplyAssets[user] > 0 && userSupplyIndex[user] != supplyIndex) {
            userSupplyAssets[user] = (userSupplyAssets[user] * supplyIndex) / userSupplyIndex[user];
            userSupplyIndex[user] = supplyIndex;
        }
        if (userBorrowAssets[user] > 0 && userBorrowIndex[user] != borrowIndex) {
            userBorrowAssets[user] = (userBorrowAssets[user] * borrowIndex) / userBorrowIndex[user];
            userBorrowIndex[user] = borrowIndex;
        }
    }

    function supply(uint256 assets) external nonReentrant whenNotPaused {
        require(assets > 0, "zero");
        _accrueInterest();
        _updateUserIndexes(msg.sender);
        if (supplyCap > 0) {
            require(totalSupplyAssets + assets <= supplyCap, "supply cap");
        }
        loanToken.safeTransferFrom(msg.sender, address(this), assets);
        userSupplyAssets[msg.sender] += assets;
        totalSupplyAssets += assets;
        emit Supply(msg.sender, assets);
    }

    function withdraw(uint256 assets) external nonReentrant whenNotPaused {
        require(assets > 0, "zero");
        _accrueInterest();
        _updateUserIndexes(msg.sender);
        require(userSupplyAssets[msg.sender] >= assets, "insufficient");
        userSupplyAssets[msg.sender] -= assets;
        totalSupplyAssets -= assets;
        loanToken.safeTransfer(msg.sender, assets);
        emit Withdraw(msg.sender, assets);
    }

    function borrow(uint256 assets) external nonReentrant whenNotPaused {
        require(assets > 0, "zero");
        _accrueInterest();
        _updateUserIndexes(msg.sender);
        if (borrowCap > 0) {
            require(totalBorrowAssets + assets <= borrowCap, "borrow cap");
        }
        if (debtCeiling > 0) {
            require(totalBorrowAssets + assets <= debtCeiling, "debt ceiling");
        }
        uint256 newUtil = ((totalBorrowAssets + assets) * 1e18) / totalSupplyAssets;
        require(newUtil <= MAX_UTILIZATION, "utilization cap");
        userBorrowAssets[msg.sender] += assets;
        totalBorrowAssets += assets;
        require(_isHealthy(msg.sender), "unhealthy");
        loanToken.safeTransfer(msg.sender, assets);
        emit Borrow(msg.sender, assets);
    }

    function repay(uint256 assets) external nonReentrant whenNotPaused {
        require(assets > 0, "zero");
        _accrueInterest();
        _updateUserIndexes(msg.sender);
        uint256 debt = userBorrowAssets[msg.sender];
        uint256 toRepay = assets > debt ? debt : assets;
        loanToken.safeTransferFrom(msg.sender, address(this), toRepay);
        userBorrowAssets[msg.sender] -= toRepay;
        totalBorrowAssets -= toRepay;
        emit Repay(msg.sender, toRepay);
    }

    function supplyCollateral(uint256 amount) external nonReentrant whenNotPaused {
        require(amount > 0, "zero");
        collateralToken.safeTransferFrom(msg.sender, address(this), amount);
        collateralBalance[msg.sender] += amount;
        emit CollateralSupplied(msg.sender, amount);
    }

    function withdrawCollateral(uint256 amount) external nonReentrant whenNotPaused {
        require(amount > 0, "zero");
        _accrueInterest();
        _updateUserIndexes(msg.sender);
        require(collateralBalance[msg.sender] >= amount, "insufficient");
        collateralBalance[msg.sender] -= amount;
        require(_isHealthy(msg.sender), "unhealthy");
        collateralToken.safeTransfer(msg.sender, amount);
        emit CollateralWithdrawn(msg.sender, amount);
    }

    function liquidate(address borrower, uint256 repayAssets) external nonReentrant whenNotPaused {
        _accrueInterest();
        _updateUserIndexes(borrower);
        require(!_isHealthy(borrower), "healthy");

        uint256 debt = userBorrowAssets[borrower];
        uint256 hf = _healthFactor(borrower);
        uint256 closeFactor = hf <= FULL_CLOSE_HF ? 1e18 : CLOSE_FACTOR;
        uint256 maxRepay = (debt * closeFactor) / 1e18;
        uint256 toRepay = repayAssets > maxRepay ? maxRepay : repayAssets;

        loanToken.safeTransferFrom(msg.sender, address(this), toRepay);
        userBorrowAssets[borrower] -= toRepay;
        totalBorrowAssets -= toRepay;

        uint256 price = _getPrice();
        uint256 seized = (toRepay * LIQUIDATION_INCENTIVE) / price;
        require(collateralBalance[borrower] >= seized, "not enough collateral");
        collateralBalance[borrower] -= seized;
        collateralToken.safeTransfer(msg.sender, seized);
        emit Liquidate(msg.sender, borrower, toRepay, seized);
    }

    function _isHealthy(address user) internal view returns (bool) {
        if (userBorrowAssets[user] == 0) return true;
        uint256 price = _getPrice();
        uint256 maxBorrow = (collateralBalance[user] * price * lltv) / 1e36;
        return userBorrowAssets[user] <= maxBorrow;
    }

    function _healthFactor(address user) internal view returns (uint256) {
        if (userBorrowAssets[user] == 0) return type(uint256).max;
        uint256 price = _getPrice();
        return (collateralBalance[user] * price * lltv) / (userBorrowAssets[user] * 1e18);
    }

    function _getPrice() internal view returns (uint256) {
        return IOracle(oracle).price();
    }

    function healthFactor(address user) external view returns (uint256) {
        return _healthFactor(user);
    }

    function getUtilization() external view returns (uint256) {
        if (totalSupplyAssets == 0) return 0;
        return (totalBorrowAssets * 1e18) / totalSupplyAssets;
    }

    function getRates() external view returns (uint256 borrowRatePerSecond, uint256 supplyRatePerSecond) {
        if (totalSupplyAssets == 0) return (0, 0);
        uint256 util = (totalBorrowAssets * 1e18) / totalSupplyAssets;
        if (util > MAX_UTILIZATION) util = MAX_UTILIZATION;
        borrowRatePerSecond = IIRM(irm).borrowRate(util);
        supplyRatePerSecond = (borrowRatePerSecond * util * (1e18 - reserveFactor)) / 1e36;
    }

    function getPrice() external view returns (uint256) {
        return _getPrice();
    }

    function maxBorrow(address user) external view returns (uint256) {
        uint256 price = _getPrice();
        return (collateralBalance[user] * price * lltv) / 1e36;
    }

    function availableLiquidity() external view returns (uint256) {
        return totalSupplyAssets > totalBorrowAssets ? totalSupplyAssets - totalBorrowAssets : 0;
    }

    function getCloseFactor(address user) external view returns (uint256) {
        if (_isHealthy(user)) return 0;
        uint256 hf = _healthFactor(user);
        return hf <= FULL_CLOSE_HF ? 1e18 : CLOSE_FACTOR;
    }

    function estimateSeize(address borrower, uint256 repayAssets) external view returns (uint256) {
        if (_isHealthy(borrower) || repayAssets == 0) return 0;
        uint256 debt = userBorrowAssets[borrower];
        uint256 hf = _healthFactor(borrower);
        uint256 closeFactor = hf <= FULL_CLOSE_HF ? 1e18 : CLOSE_FACTOR;
        uint256 maxRepay = (debt * closeFactor) / 1e18;
        uint256 toRepay = repayAssets > maxRepay ? maxRepay : repayAssets;
        uint256 price = _getPrice();
        if (price == 0) return 0;
        return (toRepay * LIQUIDATION_INCENTIVE) / price;
    }

    function getMarketSnapshot() external view returns (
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
        supplyAssets = totalSupplyAssets;
        borrowAssets = totalBorrowAssets;
        util = supplyAssets == 0 ? 0 : (borrowAssets * 1e18) / supplyAssets;
        if (util > MAX_UTILIZATION) util = MAX_UTILIZATION;
        availLiq = supplyAssets > borrowAssets ? supplyAssets - borrowAssets : 0;
        if (supplyAssets > 0) {
            borrowRate = IIRM(irm).borrowRate(util);
            supplyRate = (borrowRate * util * (1e18 - reserveFactor)) / 1e36;
        }
        price = _getPrice();
        supplyCap_ = supplyCap;
        borrowCap_ = borrowCap;
    }

    function availableUnderCaps() external view returns (uint256 supplyRemaining, uint256 borrowRemaining) {
        supplyRemaining = supplyCap == 0 ? type(uint256).max : (totalSupplyAssets >= supplyCap ? 0 : supplyCap - totalSupplyAssets);
        borrowRemaining = borrowCap == 0 ? type(uint256).max : (totalBorrowAssets >= borrowCap ? 0 : borrowCap - totalBorrowAssets);
    }

    function getUserPosition(address user) external view returns (
        uint256 supplied,
        uint256 borrowed,
        uint256 collateral,
        uint256 hf,
        uint256 maxBorrow_
    ) {
        supplied = userSupplyAssets[user];
        borrowed = userBorrowAssets[user];
        collateral = collateralBalance[user];
        hf = _healthFactor(user);
        uint256 price = _getPrice();
        maxBorrow_ = (collateral * price * lltv) / 1e36;
    }

    function getAccruedUserPosition(address user) external view returns (
        uint256 supplied,
        uint256 borrowed,
        uint256 collateral,
        uint256 hf,
        uint256 maxBorrow_
    ) {
        uint256 simSupplyIndex = supplyIndex;
        uint256 simBorrowIndex = borrowIndex;
        if (block.timestamp > lastUpdate && totalSupplyAssets > 0) {
            uint256 util = (totalBorrowAssets * 1e18) / totalSupplyAssets;
            if (util > MAX_UTILIZATION) util = MAX_UTILIZATION;
            uint256 rate = IIRM(irm).borrowRate(util);
            uint256 interest = (totalBorrowAssets * rate * (block.timestamp - lastUpdate)) / 1e18;
            if (interest > 0) {
                uint256 toSuppliers = (interest * (1e18 - reserveFactor)) / 1e18;
                uint256 newBorrowAssets = totalBorrowAssets + interest;
                uint256 newSupplyAssets = totalSupplyAssets + toSuppliers;
                simBorrowIndex = (borrowIndex * newBorrowAssets) / totalBorrowAssets;
                if (newSupplyAssets > toSuppliers) {
                    simSupplyIndex = (supplyIndex * newSupplyAssets) / totalSupplyAssets;
                }
            }
        }

        uint256 uSupplyIdx = userSupplyIndex[user] == 0 ? simSupplyIndex : userSupplyIndex[user];
        uint256 uBorrowIdx = userBorrowIndex[user] == 0 ? simBorrowIndex : userBorrowIndex[user];
        supplied = userSupplyAssets[user];
        if (supplied > 0 && uSupplyIdx != simSupplyIndex) {
            supplied = (supplied * simSupplyIndex) / uSupplyIdx;
        }
        borrowed = userBorrowAssets[user];
        if (borrowed > 0 && uBorrowIdx != simBorrowIndex) {
            borrowed = (borrowed * simBorrowIndex) / uBorrowIdx;
        }

        collateral = collateralBalance[user];
        uint256 price = _getPrice();
        if (borrowed == 0) {
            hf = type(uint256).max;
            maxBorrow_ = (collateral * price * lltv) / 1e36;
        } else {
            maxBorrow_ = (collateral * price * lltv) / 1e36;
            hf = maxBorrow_ == 0 ? 0 : (maxBorrow_ * 1e18) / borrowed;
        }
    }

    function getCurrentLTV(address user) external view returns (uint256) {
        if (collateralBalance[user] == 0 || userBorrowAssets[user] == 0) return 0;
        uint256 price = _getPrice();
        if (price == 0) return 0;
        uint256 collValue = (collateralBalance[user] * price) / 1e18;
        if (collValue == 0) return 0;
        return (userBorrowAssets[user] * 1e18) / collValue;
    }

    function getLiquidationPrice(address user) external view returns (uint256) {
        if (userBorrowAssets[user] == 0 || collateralBalance[user] == 0) return 0;
        return (userBorrowAssets[user] * 1e36) / (collateralBalance[user] * lltv);
    }

    function getBorrowCapacity(address user) external view returns (uint256) {
        uint256 price = _getPrice();
        uint256 maxB = (collateralBalance[user] * price * lltv) / 1e36;
        uint256 current = userBorrowAssets[user];
        uint256 fromHealth = maxB > current ? maxB - current : 0;

        uint256 fromLiq = totalSupplyAssets > totalBorrowAssets ? totalSupplyAssets - totalBorrowAssets : 0;

        uint256 fromCap = borrowCap == 0 ? type(uint256).max : (totalBorrowAssets >= borrowCap ? 0 : borrowCap - totalBorrowAssets);

        uint256 fromUtil = 0;
        if (totalSupplyAssets > 0) {
            uint256 maxBorrowTotal = (totalSupplyAssets * MAX_UTILIZATION) / 1e18;
            fromUtil = maxBorrowTotal > totalBorrowAssets ? maxBorrowTotal - totalBorrowAssets : 0;
        }

        uint256 capacity = fromHealth;
        if (capacity > fromLiq) capacity = fromLiq;
        if (capacity > fromCap) capacity = fromCap;
        if (capacity > fromUtil) capacity = fromUtil;
        return capacity;
    }

    function getRiskIndicators(address user) external view returns (
        uint256 hf,
        uint256 currentLTV,
        uint256 liqPrice,
        uint256 borrowCapacity,
        bool lowHFWarning,
        bool highUtilWarning
    ) {
        hf = _healthFactor(user);

        if (collateralBalance[user] == 0 || userBorrowAssets[user] == 0) {
            currentLTV = 0;
        } else {
            uint256 price = _getPrice();
            if (price == 0) {
                currentLTV = 0;
            } else {
                uint256 collValue = (collateralBalance[user] * price) / 1e18;
                currentLTV = collValue == 0 ? 0 : (userBorrowAssets[user] * 1e18) / collValue;
            }
        }

        if (userBorrowAssets[user] == 0 || collateralBalance[user] == 0) {
            liqPrice = 0;
        } else {
            liqPrice = (userBorrowAssets[user] * 1e36) / (collateralBalance[user] * lltv);
        }

        borrowCapacity = this.getBorrowCapacity(user);

        lowHFWarning = (hf < 1.2e18 && hf != type(uint256).max);

        uint256 util = totalSupplyAssets == 0 ? 0 : (totalBorrowAssets * 1e18) / totalSupplyAssets;
        highUtilWarning = util > 0.8e18;
    }

    function getAnnualizedRates() external view returns (uint256 borrowAPY, uint256 supplyAPY) {
        (uint256 bps, uint256 sps) = this.getRates();
        uint256 secondsPerYear = 365 days;
        borrowAPY = bps * secondsPerYear;
        supplyAPY = sps * secondsPerYear;
    }

    function setCaps(uint256 _supplyCap, uint256 _borrowCap) external onlyOwner {
        supplyCap = _supplyCap;
        borrowCap = _borrowCap;
        emit CapsUpdated(_supplyCap, _borrowCap);
    }

    function setReserveFactor(uint256 _reserveFactor) external onlyOwner {
        require(_reserveFactor <= 0.5e18, "reserve factor too high");
        reserveFactor = _reserveFactor;
        emit ReserveFactorUpdated(_reserveFactor);
    }

    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    function setOracle(address _oracle) external onlyOwner { oracle = _oracle; }
    function setIRM(address _irm) external onlyOwner { irm = _irm; }

    /// @notice Rates that would apply at a hypothetical utilization (for rate curve display).
    function getRatesAtUtilization(uint256 util) external view returns (uint256 borrowRatePerSecond, uint256 supplyRatePerSecond) {
        if (util > MAX_UTILIZATION) util = MAX_UTILIZATION;
        borrowRatePerSecond = IIRM(irm).borrowRate(util);
        supplyRatePerSecond = (borrowRatePerSecond * util * (1e18 - reserveFactor)) / 1e36;
    }

    /// @notice Relative distance to liquidation as a 1e18-scaled fraction of current collateral price.
    /// 0.2e18 means the collateral price can drop 20% before the position reaches HF = 1.
    /// Returns type(uint256).max if no debt.
    function getDistanceToLiquidation(address user) external view returns (uint256) {
        if (userBorrowAssets[user] == 0 || collateralBalance[user] == 0) return type(uint256).max;
        uint256 currentPrice = _getPrice();
        if (currentPrice == 0) return 0;
        uint256 liqPrice = (userBorrowAssets[user] * 1e36) / (collateralBalance[user] * lltv);
        if (currentPrice <= liqPrice) return 0;
        return ((currentPrice - liqPrice) * 1e18) / currentPrice;
    }

    // Debt ceiling (isolation-style). 0 = unlimited. Appended for upgrade safety.
    uint256 public debtCeiling;

    function availableUnderDebtCeiling() external view returns (uint256) {
        if (debtCeiling == 0) return type(uint256).max;
        return totalBorrowAssets >= debtCeiling ? 0 : debtCeiling - totalBorrowAssets;
    }

    function setDebtCeiling(uint256 _debtCeiling) external onlyOwner {
        debtCeiling = _debtCeiling;
    }

    // Protocol reserves from reserve factor + flash loan fees. Appended for upgrade safety.
    uint256 public protocolReserves;

    /// @notice Simple flash loan of the loan token. Receiver must repay amount + premium in the same transaction.
    /// Premium (9 bps) accrues to protocol reserves.
    function flashLoan(
        address receiverAddress,
        uint256 amount,
        bytes calldata params
    ) external nonReentrant whenNotPaused {
        require(amount > 0, "zero");
        uint256 available = totalSupplyAssets > totalBorrowAssets ? totalSupplyAssets - totalBorrowAssets : 0;
        require(amount <= available, "insufficient liquidity");

        uint256 premium = (amount * FLASH_LOAN_PREMIUM) / 1e18;
        loanToken.safeTransfer(receiverAddress, amount);

        require(
            IFlashLoanReceiver(receiverAddress).executeOperation(
                address(loanToken),
                amount,
                premium,
                msg.sender,
                params
            ),
            "callback failed"
        );

        uint256 repayAmount = amount + premium;
        loanToken.safeTransferFrom(receiverAddress, address(this), repayAmount);
        protocolReserves += premium;
        emit FlashLoan(receiverAddress, msg.sender, amount, premium);
        emit ReservesUpdated(protocolReserves);
    }

    function getFlashLoanPremium(uint256 amount) external pure returns (uint256) {
        return (amount * FLASH_LOAN_PREMIUM) / 1e18;
    }
}
