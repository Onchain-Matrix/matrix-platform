// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/MatrixFactory.sol";
import "../src/MatrixMarketUpgradeable.sol";

/**
 * @title CheckMultiMarket
 * @notice Post-deploy verification script for multi-market Sepolia (or mainnet) stacks.
 * Run after DeploySepoliaTest.s.sol or factory deploys.
 * Usage: forge script script/CheckMultiMarket.s.sol --rpc-url $RPC
 */
contract CheckMultiMarket is Script {
    function run() external view {
        // Set these after deploy or via env
        address factoryAddr = vm.envOr("FACTORY", address(0));
        if (factoryAddr == address(0)) {
            console.log("Set FACTORY env or hardcode for checks");
            return;
        }

        MatrixFactory factory = MatrixFactory(factoryAddr);
        uint256 count = factory.marketCount();
        console.log("Market count:", count);

        address[] memory markets = factory.getDeployedMarkets();
        for (uint256 i = 0; i < markets.length; i++) {
            MatrixMarketUpgradeable m = MatrixMarketUpgradeable(markets[i]);
            (string memory loanS, string memory collS) = m.getSymbols();
            console.log("Market", i, markets[i]);
            console.log("  Symbols:", loanS, "/", collS);
            console.log("  Effective LLTV:", m.getEffectiveLLTV());
            console.log("  E-Mode:", m.eModeEnabled());
            console.log("  RF:", m.reserveFactor());
            console.log("  Available liq:", m.availableLiquidity());
            console.log("  Paused:", m.paused());
        }

        console.log("Aggregate reserves:", factory.getAggregateReserves());
        console.log("Aggregate available liquidity:", factory.getAggregateAvailableLiquidity());
        console.log("Checks complete. Ready for frontend address book update and e2e testing.");
    }
}
