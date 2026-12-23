// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {MatrixMarket} from "../src/MatrixMarket.sol";
import {MatrixVault} from "../src/MatrixVault.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {DualOracle} from "../src/DualOracle.sol";

contract Deploy is Script {
    // Sepolia defaults (mainnet addresses used as placeholders; replace with real testnet tokens for full testing)
    address constant LOAN_TOKEN = 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48;
    address constant COLLATERAL_TOKEN = 0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2;
    address constant PRIMARY_FEED = 0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419;
    address constant SECONDARY_FEED = 0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419; // same for demo; use different feed in prod

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address owner = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        InterestRateModel irm = new InterestRateModel(
            0.8e18,
            0,
            uint256(0.04e18) / 365 days,
            uint256(0.6e18) / 365 days
        );

        DualOracle oracle = new DualOracle(PRIMARY_FEED, SECONDARY_FEED, 200); // 2% max deviation

        MatrixMarket market = new MatrixMarket(
            LOAN_TOKEN,
            COLLATERAL_TOKEN,
            address(oracle),
            address(irm),
            0.86e18,
            owner
        );

        MatrixVault vault = new MatrixVault(market, "Matrix USDC Vault", "mUSDC");

        vm.stopBroadcast();

        console.log("IRM:", address(irm));
        console.log("Oracle:", address(oracle));
        console.log("Market:", address(market));
        console.log("Vault:", address(vault));
    }
}
