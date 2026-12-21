// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "./MatrixMarket.sol";

/**
 * @title MatrixVault
 * @notice ERC4626 vault that supplies into a MatrixMarket for passive lenders.
 * Users deposit loanToken and receive vault shares that accrue market interest.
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
        super._deposit(caller, receiver, assets, shares);
        IERC20(asset()).approve(address(market), assets);
        market.supply(assets);
    }

    function _withdraw(address caller, address receiver, address owner, uint256 assets, uint256 shares) internal override {
        market.withdraw(assets);
        super._withdraw(caller, receiver, owner, assets, shares);
    }
}
