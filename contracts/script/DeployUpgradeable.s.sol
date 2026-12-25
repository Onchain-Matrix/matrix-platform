// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MatrixVault} from "../src/MatrixVault.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {DualOracle} from "../src/DualOracle.sol";

/**
 * @title DeployUpgradeable
 * @notice Deploys upgradeable MatrixMarket behind a UUPS proxy.
 * Owner is always 0x06174575CAa02D508Ce45b194bD868C3b434BeFA.
 */
contract DeployUpgradeable is Script {
    address constant OWNER = 0x06174575CAa02D508Ce45b194bD868C3b434BeFA;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");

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

        DualOracle oracle = new DualOracle(primaryFeed, secondaryFeed, 200);

        MatrixMarketUpgradeable implementation = new MatrixMarketUpgradeable();

        bytes memory initData = abi.encodeCall(
            MatrixMarketUpgradeable.initialize,
            (loanToken, collateralToken, address(oracle), address(irm), 0.86e18, OWNER)
        );

        ERC1967Proxy proxy = new ERC1967Proxy(address(implementation), initData);

        MatrixVault vault = new MatrixVault(
            MatrixMarketUpgradeable(address(proxy)),
            "Matrix Treasury Vault",
            "mVAULT"
        );

        vm.stopBroadcast();

        console.log("Owner:", OWNER);
        console.log("Implementation:", address(implementation));
        console.log("Market Proxy:", address(proxy));
        console.log("Vault:", address(vault));
        console.log("Oracle:", address(oracle));
        console.log("IRM:", address(irm));
    }
}
