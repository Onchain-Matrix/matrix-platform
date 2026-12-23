// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {MatrixMarket} from "../src/MatrixMarket.sol";
import {MatrixVault} from "../src/MatrixVault.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {DualOracle} from "../src/DualOracle.sol";

/**
 * @title Deploy
 * @notice Deploy MatrixMarket + MatrixVault + DualOracle + IRM on any EVM chain.
 * Uses the same PRIVATE_KEY for all chains. Token and feed addresses come from env.
 *
 * Usage (example Sepolia):
 *   export PRIVATE_KEY=0x...
 *   export LOAN_TOKEN=0x...
 *   export COLLATERAL_TOKEN=0x...
 *   export PRIMARY_FEED=0x...
 *   export SECONDARY_FEED=0x...
 *   forge script script/Deploy.s.sol --rpc-url $RPC --broadcast
 */
contract Deploy is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address owner = vm.addr(deployerPrivateKey);

        address loanToken = vm.envAddress("LOAN_TOKEN");
        address collateralToken = vm.envAddress("COLLATERAL_TOKEN");
        address primaryFeed = vm.envAddress("PRIMARY_FEED");
        address secondaryFeed = vm.envAddress("SECONDARY_FEED");

        vm.startBroadcast(deployerPrivateKey);

        InterestRateModel irm = new InterestRateModel(
            0.8e18,
            0,
            uint256(0.04e18) / 365 days,
            uint256(0.6e18) / 365 days
        );

        DualOracle oracle = new DualOracle(primaryFeed, secondaryFeed, 200); // 2% max deviation

        MatrixMarket market = new MatrixMarket(
            loanToken,
            collateralToken,
            address(oracle),
            address(irm),
            0.86e18,
            owner
        );

        MatrixVault vault = new MatrixVault(market, "Matrix Treasury Vault", "mVAULT");

        vm.stopBroadcast();

        console.log("Owner:", owner);
        console.log("IRM:", address(irm));
        console.log("Oracle:", address(oracle));
        console.log("Market:", address(market));
        console.log("Vault:", address(vault));
    }
}
