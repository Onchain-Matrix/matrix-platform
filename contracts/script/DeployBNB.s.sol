// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {MatrixMarket} from "../src/MatrixMarket.sol";
import {MatrixVault} from "../src/MatrixVault.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {DualOracle} from "../src/DualOracle.sol";

/// @notice Deploy to BNB testnet (Chapel). Update token/feed addresses for real testnet tokens.
contract DeployBNB is Script {
    address constant LOAN_TOKEN = 0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d; // USDC on BSC
    address constant COLLATERAL_TOKEN = 0x2170Ed0880ac9A755fd29B2688956BD959F933F8; // ETH
    address constant PRIMARY_FEED = 0x9ef1B8c0E4F7dc8bF5719Ea496883DC6401d5b2e; // ETH/USD
    address constant SECONDARY_FEED = 0x9ef1B8c0E4F7dc8bF5719Ea496883DC6401d5b2e;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address owner = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        InterestRateModel irm = new InterestRateModel(0.8e18, 0, uint256(0.04e18) / 365 days, uint256(0.6e18) / 365 days);
        DualOracle oracle = new DualOracle(PRIMARY_FEED, SECONDARY_FEED, 200);
        MatrixMarket market = new MatrixMarket(LOAN_TOKEN, COLLATERAL_TOKEN, address(oracle), address(irm), 0.86e18, owner);
        MatrixVault vault = new MatrixVault(market, "Matrix USDC Vault", "mUSDC");

        vm.stopBroadcast();

        console.log("BNB Oracle:", address(oracle));
        console.log("BNB Market:", address(market));
        console.log("BNB Vault:", address(vault));
    }
}
