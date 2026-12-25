// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./MatrixMarket.sol";

/**
 * @title MatrixVault
 * @notice ERC-4626 vault that supplies into a MatrixMarket.
 * totalAssets reads the live market position so interest is reflected in share price.
 */
contract MatrixVault is ERC4626 {
    using SafeERC20 for IERC20;

    MatrixMarket public immutable market;

    constructor(MatrixMarket _market, string memory name, string memory symbol)
        ERC20(name, symbol)
        ERC4626(IERC20(address(_market.loanToken())))
    {
        market = _market;
    }

    function totalAssets() public view override returns (uint256) {
        return market.userSupplyAssets(address(this));
    }

    function _deposit(address caller, address receiver, uint256 assets, uint256 shares) internal override {
        IERC20(asset()).safeTransferFrom(caller, address(this), assets);
        IERC20(asset()).forceApprove(address(market), assets);
        market.supply(assets);
        _mint(receiver, shares);
    }

    function _withdraw(address caller, address receiver, address owner, uint256 assets, uint256 shares) internal override {
        if (caller != owner) {
            _spendAllowance(owner, caller, shares);
        }
        _burn(owner, shares);
        market.withdraw(assets);
        IERC20(asset()).safeTransfer(receiver, assets);
    }

    /// @notice Preview how many shares a deposit would mint at the current index.
    function previewDeposit(uint256 assets) public view override returns (uint256) {
        return convertToShares(assets);
    }

    /// @notice Preview how many assets a share redemption would return.
    function previewRedeem(uint256 shares) public view override returns (uint256) {
        return convertToAssets(shares);
    }
}
