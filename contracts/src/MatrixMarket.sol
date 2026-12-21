// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

interface IOracle {
    function price() external view returns (uint256);
}

interface IIRM {
    function borrowRate(uint256 utilization) external view returns (uint256);
}

/**
 * @title MatrixMarket
 * @notice Isolated lending market with health-factor checks, OpenZeppelin safety, and Chainlink-compatible oracle.
 */
contract MatrixMarket is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable loanToken;
    IERC20 public immutable collateralToken;
    IOracle public oracle;
    IIRM public immutable irm;
    uint256 public immutable lltv;

    uint256 public totalSupplyAssets;
    uint256 public totalBorrowAssets;
    uint256 public totalSupplyShares;
    uint256 public totalBorrowShares;
    uint256 public lastAccrual = block.timestamp;

    mapping(address => uint256) public supplyShares;
    mapping(address => uint256) public borrowShares;
    mapping(address => uint256) public collateralBalance;

    event Supply(address indexed user, uint256 assets, uint256 shares);
    event Withdraw(address indexed user, uint256 assets, uint256 shares);
    event Borrow(address indexed user, uint256 assets, uint256 shares);
    event Repay(address indexed user, uint256 assets, uint256 shares);
    event SupplyCollateral(address indexed user, uint256 amount);
    event WithdrawCollateral(address indexed user, uint256 amount);
    event Liquidate(address indexed liquidator, address indexed borrower, uint256 repaidAssets, uint256 seizedCollateral);
    event OracleUpdated(address indexed newOracle);

    constructor(
        address _loan,
        address _collateral,
        address _oracle,
        address _irm,
        uint256 _lltv,
        address _owner
    ) Ownable(_owner) {
        loanToken = IERC20(_loan);
        collateralToken = IERC20(_collateral);
        oracle = IOracle(_oracle);
        irm = IIRM(_irm);
        lltv = _lltv;
    }

    function setOracle(address _oracle) external onlyOwner {
        oracle = IOracle(_oracle);
        emit OracleUpdated(_oracle);
    }

    function accrueInterest() public {
        uint256 elapsed = block.timestamp - lastAccrual;
        if (elapsed == 0 || totalBorrowAssets == 0) {
            lastAccrual = block.timestamp;
            return;
        }
        uint256 util = totalSupplyAssets == 0 ? 0 : (totalBorrowAssets * 1e18) / totalSupplyAssets;
        uint256 rate = irm.borrowRate(util);
        uint256 interest = (totalBorrowAssets * rate * elapsed) / 1e18;
        totalBorrowAssets += interest;
        totalSupplyAssets += interest;
        lastAccrual = block.timestamp;
    }

    function supply(uint256 assets) external nonReentrant {
        accrueInterest();
        require(assets > 0, "zero assets");
        uint256 shares = totalSupplyShares == 0 ? assets : (assets * totalSupplyShares) / totalSupplyAssets;
        supplyShares[msg.sender] += shares;
        totalSupplyShares += shares;
        totalSupplyAssets += assets;
        loanToken.safeTransferFrom(msg.sender, address(this), assets);
        emit Supply(msg.sender, assets, shares);
    }

    function withdraw(uint256 assets) external nonReentrant {
        accrueInterest();
        uint256 shares = (assets * totalSupplyShares) / totalSupplyAssets;
        require(supplyShares[msg.sender] >= shares, "insufficient shares");
        supplyShares[msg.sender] -= shares;
        totalSupplyShares -= shares;
        totalSupplyAssets -= assets;
        loanToken.safeTransfer(msg.sender, assets);
        emit Withdraw(msg.sender, assets, shares);
    }

    function supplyCollateral(uint256 amount) external nonReentrant {
        require(amount > 0, "zero");
        collateralBalance[msg.sender] += amount;
        collateralToken.safeTransferFrom(msg.sender, address(this), amount);
        emit SupplyCollateral(msg.sender, amount);
    }

    function withdrawCollateral(uint256 amount) external nonReentrant {
        require(collateralBalance[msg.sender] >= amount, "insufficient collateral");
        collateralBalance[msg.sender] -= amount;

        uint256 debt = userBorrowAssets(msg.sender);
        if (debt > 0) {
            uint256 price = oracle.price();
            uint256 remainingCollatValue = (collateralBalance[msg.sender] * price) / 1e18;
            uint256 maxBorrow = (remainingCollatValue * lltv) / 1e18;
            require(debt <= maxBorrow, "unhealthy after withdraw");
        }

        collateralToken.safeTransfer(msg.sender, amount);
        emit WithdrawCollateral(msg.sender, amount);
    }

    function borrow(uint256 assets) external nonReentrant {
        accrueInterest();
        require(assets > 0 && assets <= totalSupplyAssets - totalBorrowAssets, "insufficient liquidity");

        uint256 price = oracle.price();
        uint256 collatValue = (collateralBalance[msg.sender] * price) / 1e18;
        uint256 maxBorrow = (collatValue * lltv) / 1e18;
        uint256 currentDebt = userBorrowAssets(msg.sender);
        require(currentDebt + assets <= maxBorrow, "exceeds max borrow");

        uint256 shares = totalBorrowShares == 0 ? assets : (assets * totalBorrowShares) / totalBorrowAssets;
        borrowShares[msg.sender] += shares;
        totalBorrowShares += shares;
        totalBorrowAssets += assets;
        loanToken.safeTransfer(msg.sender, assets);
        emit Borrow(msg.sender, assets, shares);
    }

    function repay(uint256 assets) external nonReentrant {
        accrueInterest();
        uint256 shares = (assets * totalBorrowShares) / totalBorrowAssets;
        require(borrowShares[msg.sender] >= shares, "over-repay");
        borrowShares[msg.sender] -= shares;
        totalBorrowShares -= shares;
        totalBorrowAssets -= assets;
        loanToken.safeTransferFrom(msg.sender, address(this), assets);
        emit Repay(msg.sender, assets, shares);
    }

    function liquidate(address borrower, uint256 repayAssets) external nonReentrant {
        accrueInterest();
        uint256 price = oracle.price();
        uint256 debt = userBorrowAssets(borrower);
        uint256 collatValue = (collateralBalance[borrower] * price) / 1e18;
        require(debt > (collatValue * lltv) / 1e18, "position healthy");

        uint256 seized = (repayAssets * 1e18 * 105) / (price * 100);
        require(seized <= collateralBalance[borrower], "not enough collateral");

        uint256 shares = (repayAssets * totalBorrowShares) / totalBorrowAssets;
        borrowShares[borrower] -= shares;
        totalBorrowShares -= shares;
        totalBorrowAssets -= repayAssets;
        collateralBalance[borrower] -= seized;

        loanToken.safeTransferFrom(msg.sender, address(this), repayAssets);
        collateralToken.safeTransfer(msg.sender, seized);
        emit Liquidate(msg.sender, borrower, repayAssets, seized);
    }

    function getUtilization() external view returns (uint256) {
        return totalSupplyAssets == 0 ? 0 : (totalBorrowAssets * 1e18) / totalSupplyAssets;
    }

    function userSupplyAssets(address user) public view returns (uint256) {
        return totalSupplyShares == 0 ? 0 : (supplyShares[user] * totalSupplyAssets) / totalSupplyShares;
    }

    function userBorrowAssets(address user) public view returns (uint256) {
        return totalBorrowShares == 0 ? 0 : (borrowShares[user] * totalBorrowAssets) / totalBorrowShares;
    }

    function healthFactor(address user) external view returns (uint256) {
        uint256 debt = userBorrowAssets(user);
        if (debt == 0) return type(uint256).max;
        uint256 price = oracle.price();
        uint256 collatValue = (collateralBalance[user] * price) / 1e18;
        return (collatValue * lltv) / debt;
    }
}
