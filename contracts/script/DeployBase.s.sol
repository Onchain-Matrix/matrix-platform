// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {MatrixMarket} from "../src/MatrixMarket.sol";
import {MatrixVault} from "../src/MatrixVault.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {DualOracle} from "../src/DualOracle.sol";

/// @notice Deploy to Base. Update token/feed addresses as needed.
contract DeployBase is Script {
    address constant LOAN_TOKEN = 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913; // USDC
    address constant COLLATERAL_TOKEN = 0x4200000000000000000000000000000000000006; // WETH
    address constant PRIMARY_FEED = 0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70; // ETH/USD
    address constant SECONDARY_FEED = 0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address owner = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        InterestRateModel irm = new InterestRateModel(0.8e18, 0, uint256(0.04e18) / 365 days, uint256(0.6e18) / 365 days);
        DualOracle oracle = new DualOracle(PRIMARY_FEED, SECONDARY_FEED, 200);
        MatrixMarket market = new MatrixMarket(LOAN_TOKEN, COLLATERAL_TOKEN, address(oracle), address(irm), 0.86e18, owner);
        MatrixVault vault = new MatrixVault(market, "Matrix USDC Vault", "mUSDC");

        vm.stopBroadcast();

        console.log("Base Oracle:", address(oracle));
        console.log("Base Market:", address(market));
        console.log("Base Vault:", address(vault));
    }
}
