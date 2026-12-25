// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MatrixVaultUpgradeable} from "../src/MatrixVaultUpgradeable.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {DualOracle} from "../src/DualOracle.sol";

/**
 * @title DeployUpgradeable
 * @notice Deploys both MatrixMarket and MatrixVault behind UUPS proxies.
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

        // Market
        MatrixMarketUpgradeable marketImpl = new MatrixMarketUpgradeable();
        bytes memory marketInit = abi.encodeCall(
            MatrixMarketUpgradeable.initialize,
            (loanToken, collateralToken, address(oracle), address(irm), 0.86e18, OWNER)
        );
        ERC1967Proxy marketProxy = new ERC1967Proxy(address(marketImpl), marketInit);

        // Vault
        MatrixVaultUpgradeable vaultImpl = new MatrixVaultUpgradeable();
        bytes memory vaultInit = abi.encodeCall(
            MatrixVaultUpgradeable.initialize,
            (address(marketProxy), "Matrix Treasury Vault", "mVAULT", OWNER)
        );
        ERC1967Proxy vaultProxy = new ERC1967Proxy(address(vaultImpl), vaultInit);

        vm.stopBroadcast();

        console.log("Owner:", OWNER);
        console.log("Market Implementation:", address(marketImpl));
        console.log("Market Proxy:", address(marketProxy));
        console.log("Vault Implementation:", address(vaultImpl));
        console.log("Vault Proxy:", address(vaultProxy));
        console.log("Oracle:", address(oracle));
        console.log("IRM:", address(irm));
    }
}
