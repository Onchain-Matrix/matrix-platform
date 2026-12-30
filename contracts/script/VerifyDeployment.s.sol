// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/MatrixFactory.sol";

/// @title VerifyDeployment
/// @notice Post-deploy checks for Matrix markets and factory.
/// Run after DeploySepoliaTest.s.sol or mainnet deploy to confirm ownership, params, and basic health.
/// Usage: forge script script/VerifyDeployment.s.sol --rpc-url $RPC --private-key $PK
/// Set MARKET and FACTORY env vars.
/// Now includes e-mode category readiness notes and isolation aggregate.
contract VerifyDeployment is Script {
    function run() external view {
        address marketAddr = vm.envAddress("MARKET");
        address factoryAddr = vm.envOr("FACTORY", address(0));

        MatrixMarketUpgradeable market = MatrixMarketUpgradeable(marketAddr);

        console.log("=== Market Verification ===");
        console.log("Market:", marketAddr);
        console.log("Owner:", market.owner());
        console.log("Loan:", address(market.loanToken()));
        console.log("Collateral:", address(market.collateralToken()));
        console.log("Base LLTV:", market.baseLLTV());
        console.log("E-Mode enabled:", market.eModeEnabled());
        console.log("Effective LLTV:", market.getEffectiveLLTV());
        console.log("Reserve Factor:", market.reserveFactor());
        console.log("Liquidation Incentive:", market.liquidationIncentive());
        console.log("Supply Cap:", market.supplyCap());
        console.log("Borrow Cap:", market.borrowCap());
        console.log("Debt Ceiling:", market.debtCeiling());
        console.log("Isolation Mode:", market.isolationMode());
        console.log("Paused:", market.paused());
        console.log("Supply Index:", market.supplyIndex());
        console.log("Borrow Index:", market.borrowIndex());

        // Basic solvency / view sanity
        uint256 supply = market.totalSupplyAssets();
        uint256 borrow = market.totalBorrowAssets();
        uint256 reserves = market.protocolReserves();
        console.log("Total Supply Assets:", supply);
        console.log("Total Borrow Assets:", borrow);
        console.log("Protocol Reserves:", reserves);
        console.log("Available Liquidity:", market.availableLiquidity());
        console.log("Available under Debt Ceiling:", market.availableUnderDebtCeiling());

        console.log("\\nE-Mode categories: use setEModeCategory(id, lltv, label) post-deploy for Aave-style correlated efficiency.");
        console.log("Users call setUserEMode(id) to opt in (health-checked).");
        console.log("Isolation mode can be toggled via factory.setMarketIsolationMode for multi-market ops.");

        if (factoryAddr != address(0)) {
            MatrixFactory factory = MatrixFactory(factoryAddr);
            console.log("\\n=== Factory Verification ===");
            console.log("Factory:", factoryAddr);
            console.log("Owner:", factory.owner());
            console.log("Implementation:", factory.implementation());
            console.log("Market Count:", factory.marketCount());
            console.log("Isolation Markets:", factory.getIsolationMarketCount());
            address[] memory markets = factory.getDeployedMarkets();
            for (uint256 i = 0; i < markets.length; i++) {
                console.log("Deployed Market", i, ":", markets[i]);
            }
        }

        console.log("\\nVerification complete. Update frontend addresses.ts and markets.ts with confirmed values.");
        console.log("For Sepolia testing: run TransferOwnershipToTimelock.s.sol after this.");
        console.log("Use factory.getAllMarketsRiskOverview for dashboard heatmaps.");
    }
}
