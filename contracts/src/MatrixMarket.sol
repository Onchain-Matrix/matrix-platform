// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./interfaces/IIRM.sol";

/**
 * @title MatrixMarket
 * @notice Isolated lending market. Supply loan tokens to earn interest, post collateral and borrow.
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

    mapping(address => uint256) public userSupplyAssets;
    mapping(address => uint256) public userBorrowAssets;
    mapping(address => uint256) public collateralBalance;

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
    }

    function supply(uint256 assets) external nonReentrant {
        loanToken.safeTransferFrom(msg.sender, address(this), assets);
        userSupplyAssets[msg.sender] += assets;
        totalSupplyAssets += assets;
    }

    function withdraw(uint256 assets) external nonReentrant {
        userSupplyAssets[msg.sender] -= assets;
        totalSupplyAssets -= assets;
        loanToken.safeTransfer(msg.sender, assets);
    }

    function borrow(uint256 assets) external nonReentrant {
        userBorrowAssets[msg.sender] += assets;
        totalBorrowAssets += assets;
        loanToken.safeTransfer(msg.sender, assets);
    }

    function repay(uint256 assets) external nonReentrant {
        loanToken.safeTransferFrom(msg.sender, address(this), assets);
        userBorrowAssets[msg.sender] -= assets;
        totalBorrowAssets -= assets;
    }

    function supplyCollateral(uint256 amount) external nonReentrant {
        collateralToken.safeTransferFrom(msg.sender, address(this), amount);
        collateralBalance[msg.sender] += amount;
    }

    function withdrawCollateral(uint256 amount) external nonReentrant {
        collateralBalance[msg.sender] -= amount;
        collateralToken.safeTransfer(msg.sender, amount);
    }

    function healthFactor(address user) external view returns (uint256) {
        if (userBorrowAssets[user] == 0) return type(uint256).max;
        return (collateralBalance[user] * lltv) / userBorrowAssets[user];
    }

    function getUtilization() external view returns (uint256) {
        if (totalSupplyAssets == 0) return 0;
        return (totalBorrowAssets * 1e18) / totalSupplyAssets;
    }
}
