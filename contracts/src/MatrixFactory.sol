// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {MatrixMarketUpgradeable} from "./MatrixMarketUpgradeable.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

/**
 * @title MatrixFactory
 * @notice Deploys isolated MatrixMarketUpgradeable proxies for different collateral tokens.
 * Enables multi-market support (one market per collateral / loan pair).
 */
contract MatrixFactory {
    address public immutable implementation;
    address public owner;

    event MarketDeployed(address indexed market, address loanToken, address collateralToken, uint256 lltv);

    constructor(address _implementation, address _owner) {
        implementation = _implementation;
        owner = _owner;
    }

    function deployMarket(
        address loanToken,
        address collateralToken,
        address oracle,
        address irm,
        uint256 lltv
    ) external returns (address market) {
        require(msg.sender == owner, "only owner");
        bytes memory initData = abi.encodeCall(
            MatrixMarketUpgradeable.initialize,
            (loanToken, collateralToken, oracle, irm, lltv, owner)
        );
        market = address(new ERC1967Proxy(implementation, initData));
        emit MarketDeployed(market, loanToken, collateralToken, lltv);
    }
}
