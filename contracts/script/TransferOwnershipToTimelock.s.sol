// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/MatrixFactory.sol";
import "../src/MatrixTimelock.sol";

/// @title TransferOwnershipToTimelock
/// @notice Post-deploy script for mainnet/Sepolia readiness: transfers market and factory ownership to MatrixTimelock.
/// Run after VerifyDeployment.s.sol confirms params.
/// Usage: forge script script/TransferOwnershipToTimelock.s.sol --rpc-url $RPC --broadcast
contract TransferOwnershipToTimelock is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address marketAddr = vm.envAddress("MARKET");
        address factoryAddr = vm.envAddress("FACTORY");
        address timelockAddr = vm.envAddress("TIMELOCK");

        vm.startBroadcast(deployerPrivateKey);

        MatrixMarketUpgradeable market = MatrixMarketUpgradeable(marketAddr);
        MatrixFactory factory = MatrixFactory(factoryAddr);
        MatrixTimelock timelock = MatrixTimelock(timelockAddr);

        // Transfer market ownership (OwnableUpgradeable)
        market.transferOwnership(timelockAddr);

        // Transfer factory ownership
        factory.transferOwnership(timelockAddr);

        console.log("Transferred market ownership to timelock:", timelockAddr);
        console.log("Transferred factory ownership to timelock:", timelockAddr);
        console.log("Timelock delay:", timelock.delay());

        vm.stopBroadcast();
    }
}
