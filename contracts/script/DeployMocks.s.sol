// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {MockERC20} from "../src/MockERC20.sol";

contract DeployMocks is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address owner = vm.addr(pk);

        vm.startBroadcast(pk);

        // Stables (6 decimals)
        MockERC20 usdc = new MockERC20("Mock USDC", "mUSDC", 6, owner);
        MockERC20 usdt = new MockERC20("Mock USDT", "mUSDT", 6, owner);

        // RWA-style tokens (18 decimals)
        MockERC20 nvda = new MockERC20("Mock NVDAon", "mNVDA", 18, owner);
        MockERC20 tsla = new MockERC20("Mock TSLAx", "mTSLA", 18, owner);
        MockERC20 paxg = new MockERC20("Mock PAXG", "mPAXG", 18, owner);

        // Mint large supplies to owner for testing
        uint256 stableAmount = 1_000_000 * 10**6;
        uint256 rwaAmount = 100_000 * 10**18;

        usdc.mint(owner, stableAmount);
        usdt.mint(owner, stableAmount);
        nvda.mint(owner, rwaAmount);
        tsla.mint(owner, rwaAmount);
        paxg.mint(owner, rwaAmount);

        vm.stopBroadcast();

        console.log("Mock USDC:", address(usdc));
        console.log("Mock USDT:", address(usdt));
        console.log("Mock NVDA:", address(nvda));
        console.log("Mock TSLA:", address(tsla));
        console.log("Mock PAXG:", address(paxg));
    }
}
