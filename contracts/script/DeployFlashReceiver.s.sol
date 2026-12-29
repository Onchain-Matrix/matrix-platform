// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/FlashLoanReceiver.sol";

/**
 * @title DeployFlashReceiver
 * @notice Deploy a test FlashLoanReceiver for the live Sepolia MatrixMarket proxy.
 * Usage:
 *   forge script script/DeployFlashReceiver.s.sol --rpc-url $SEPOLIA_RPC --private-key $PRIVATE_KEY --broadcast
 * Then use the deployed address in the frontend flash loan UI.
 */
contract DeployFlashReceiver is Script {
    address constant SEPOLIA_MARKET = 0xc0A714129B32A6E68b8B664eCD6b4C79CFfd4804;
    address constant SEPOLIA_LOAN = 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48; // placeholder USDC; update if mock

    function run() external {
        vm.startBroadcast();
        FlashLoanReceiver receiver = new FlashLoanReceiver(SEPOLIA_MARKET, SEPOLIA_LOAN);
        console.log("FlashLoanReceiver deployed at:", address(receiver));
        console.log("Market:", SEPOLIA_MARKET);
        vm.stopBroadcast();
    }
}
