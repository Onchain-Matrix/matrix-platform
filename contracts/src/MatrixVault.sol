// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "./MatrixMarket.sol";

/**
 * @title MatrixVault
 * @notice ERC4626 vault that supplies into a MatrixMarket for passive lenders.
 */
contract MatrixVault is ERC4626 {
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
        IERC20(asset()).transferFrom(caller, address(this), assets);
        IERC20(asset()).approve(address(market), assets);
        market.supply(assets);
        _mint(receiver, shares);
    }

    function _withdraw(address caller, address receiver, address owner, uint256 assets, uint256 shares) internal override {
        if (caller != owner) {
            _spendAllowance(owner, caller, shares);
        }
        _burn(owner, shares);
        market.withdraw(assets);
        IERC20(asset()).transfer(receiver, assets);
    }
}
