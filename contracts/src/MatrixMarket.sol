// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./MatrixMarketUpgradeable.sol";

/**
 * @title MatrixMarket
 * @notice Non-upgradeable alias / convenience wrapper.
 * For production use MatrixMarketUpgradeable behind a proxy.
 */
contract MatrixMarket is MatrixMarketUpgradeable {
    // Inherits all logic. Prefer upgradeable variant for mainnets.
}
