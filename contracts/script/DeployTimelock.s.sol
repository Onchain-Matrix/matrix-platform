// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/MatrixTimelock.sol";

/**
 * @title DeployTimelock
 * @notice Deploys MatrixTimelock for delayed parameter changes.
 * After deploy, transfer market ownership to the timelock address.
 * Use helpers like queueSetReserveFactor for common actions.
 * For Sepolia testing: run with forge script --broadcast --rpc-url sepolia
 */
contract DeployTimelock is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address owner = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        MatrixTimelock timelock = new MatrixTimelock(owner);

        vm.stopBroadcast();

        console.log("MatrixTimelock deployed at:", address(timelock));
        console.log("Owner:", owner);
        console.log("Default delay:", timelock.delay());
        console.log("Next: transferOwnership of markets to this address, then use queue helpers.");
    }
}