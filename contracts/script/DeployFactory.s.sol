// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MatrixFactory} from "../src/MatrixFactory.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";

/**
 * @title DeployFactory
 * @notice Deploy implementation + MatrixFactory for multi-market (isolated) deployments.
 * After deploy, update frontend/config/addresses.ts factory field and markets.ts.
 *
 * Usage:
 *   forge script script/DeployFactory.s.sol --rpc-url $RPC --broadcast --verify
 */
contract DeployFactory is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address owner = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        MatrixMarketUpgradeable impl = new MatrixMarketUpgradeable();
        MatrixFactory factory = new MatrixFactory(address(impl), owner);

        // Optional: deploy a sample IRM for reuse
        InterestRateModel irm = new InterestRateModel(
            0.8e18, // kink
            0,      // base rate
            uint256(0.04e18) / 365 days, // slope1
            uint256(0.6e18) / 365 days  // slope2
        );

        vm.stopBroadcast();

        console.log("Owner:", owner);
        console.log("Implementation:", address(impl));
        console.log("Factory:", address(factory));
        console.log("Sample IRM:", address(irm));
        console.log("Update ADDRESS_BOOK factory and deploy markets via factory.deployMarketWithParams / deployMarketWithEMode");
    }
}
