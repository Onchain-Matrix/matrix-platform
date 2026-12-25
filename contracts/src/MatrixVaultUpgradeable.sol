// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {ERC4626Upgradeable} from "@openzeppelin/contracts-upgradeable/token/ERC20/extensions/ERC4626Upgradeable.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./MatrixMarketUpgradeable.sol";

/**
 * @title MatrixVaultUpgradeable
 * @notice Upgradeable ERC-4626 vault. Logic can be replaced by the owner via UUPS proxy.
 * Owner: 0x06174575CAa02D508Ce45b194bD868C3b434BeFA
 */
contract MatrixVaultUpgradeable is UUPSUpgradeable, OwnableUpgradeable, ERC4626Upgradeable {
    using SafeERC20 for IERC20;

    MatrixMarketUpgradeable public market;

    event Upgraded(address indexed implementation);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(
        address _market,
        string memory name,
        string memory symbol,
        address _owner
    ) external initializer {
        __Ownable_init(_owner);
        __ERC20_init(name, symbol);
        __ERC4626_init(IERC20(address(MatrixMarketUpgradeable(_market).loanToken())));
        __UUPSUpgradeable_init();

        market = MatrixMarketUpgradeable(_market);
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyOwner {
        emit Upgraded(newImplementation);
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
}
