// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./interfaces/IIRM.sol";
import "./interfaces/AggregatorV3Interface.sol";

/**
 * @title MatrixMarket
 * @notice Isolated lending market with interest accrual, health checks, and liquidation.
 */
contract MatrixMarket is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable loanToken;
    IERC20 public immutable collateralToken;
    address public oracle;
    address public irm;
    uint256 public immutable lltv;

    uint256 public totalSupplyAssets;
    uint256 public totalBorrowAssets;
    uint256 public lastUpdate;

    mapping(address => uint256) public userSupplyAssets;
    mapping(address => uint256) public userBorrowAssets;
    mapping(address => uint256) public collateralBalance;

    event Supply(address indexed user, uint256 assets);
    event Withdraw(address indexed user, uint256 assets);
    event Borrow(address indexed user, uint256 assets);
    event Repay(address indexed user, uint256 assets);
    event Liquidate(address indexed liquidator, address indexed borrower, uint256 repaid, uint256 seized);

    constructor(
        address _loanToken,
        address _collateralToken,
        address _oracle,
        address _irm,
        uint256 _lltv,
        address _owner
    ) Ownable(_owner) {
        loanToken = IERC20(_loanToken);
        collateralToken = IERC20(_collateralToken);
        oracle = _oracle;
        irm = _irm;
        lltv = _lltv;
        lastUpdate = block.timestamp;
    }

    function _accrueInterest() internal {
        if (block.timestamp == lastUpdate || totalSupplyAssets == 0) return;
        uint256 util = (totalBorrowAssets * 1e18) / totalSupplyAssets;
        uint256 rate = IIRM(irm).borrowRate(util);
        uint256 interest = (totalBorrowAssets * rate * (block.timestamp - lastUpdate)) / 1e18;
        totalBorrowAssets += interest;
        totalSupplyAssets += interest;
        lastUpdate = block.timestamp;
    }

    function supply(uint256 assets) external nonReentrant {
        _accrueInterest();
        loanToken.safeTransferFrom(msg.sender, address(this), assets);
        userSupplyAssets[msg.sender] += assets;
        totalSupplyAssets += assets;
        emit Supply(msg.sender, assets);
    }

    function withdraw(uint256 assets) external nonReentrant {
        _accrueInterest();
        userSupplyAssets[msg.sender] -= assets;
        totalSupplyAssets -= assets;
        loanToken.safeTransfer(msg.sender, assets);
        emit Withdraw(msg.sender, assets);
    }

    function borrow(uint256 assets) external nonReentrant {
        _accrueInterest();
        userBorrowAssets[msg.sender] += assets;
        totalBorrowAssets += assets;
        require(_isHealthy(msg.sender), "unhealthy");
        loanToken.safeTransfer(msg.sender, assets);
        emit Borrow(msg.sender, assets);
    }

    function repay(uint256 assets) external nonReentrant {
        _accrueInterest();
        loanToken.safeTransferFrom(msg.sender, address(this), assets);
        userBorrowAssets[msg.sender] -= assets;
        totalBorrowAssets -= assets;
        emit Repay(msg.sender, assets);
    }

    function supplyCollateral(uint256 amount) external nonReentrant {
        collateralToken.safeTransferFrom(msg.sender, address(this), amount);
        collateralBalance[msg.sender] += amount;
    }

    function withdrawCollateral(uint256 amount) external nonReentrant {
        collateralBalance[msg.sender] -= amount;
        require(_isHealthy(msg.sender), "unhealthy");
        collateralToken.safeTransfer(msg.sender, amount);
    }

    function liquidate(address borrower, uint256 repayAssets) external nonReentrant {
        _accrueInterest();
        require(!_isHealthy(borrower), "healthy");
        loanToken.safeTransferFrom(msg.sender, address(this), repayAssets);
        userBorrowAssets[borrower] -= repayAssets;
        totalBorrowAssets -= repayAssets;

        uint256 price = _getPrice();
        uint256 seized = (repayAssets * 1e18 * 105) / (price * 100);
        collateralBalance[borrower] -= seized;
        collateralToken.safeTransfer(msg.sender, seized);
        emit Liquidate(msg.sender, borrower, repayAssets, seized);
    }

    function _isHealthy(address user) internal view returns (bool) {
        if (userBorrowAssets[user] == 0) return true;
        uint256 price = _getPrice();
        uint256 maxBorrow = (collateralBalance[user] * price * lltv) / 1e36;
        return userBorrowAssets[user] <= maxBorrow;
    }

    function _getPrice() internal view returns (uint256) {
        (, int256 answer,,,) = AggregatorV3Interface(oracle).latestRoundData();
        require(answer > 0, "bad price");
        uint8 dec = AggregatorV3Interface(oracle).decimals();
        if (dec < 18) return uint256(answer) * (10 ** (18 - dec));
        return uint256(answer) / (10 ** (dec - 18));
    }

    function healthFactor(address user) external view returns (uint256) {
        if (userBorrowAssets[user] == 0) return type(uint256).max;
        uint256 price = _getPrice();
        return (collateralBalance[user] * price * lltv) / (userBorrowAssets[user] * 1e18);
    }

    function getUtilization() external view returns (uint256) {
        if (totalSupplyAssets == 0) return 0;
        return (totalBorrowAssets * 1e18) / totalSupplyAssets;
    }
}
