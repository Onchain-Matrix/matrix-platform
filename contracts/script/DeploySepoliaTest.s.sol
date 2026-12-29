// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/MatrixFactory.sol";
import "../src/FlashLoanReceiver.sol";
import "../src/MatrixTimelock.sol";
import "../src/MockERC20.sol";
import "../src/MockOracle.sol";
import "../src/InterestRateModel.sol";
import "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

/// @title DeploySepoliaTest
/// @notice One-shot script for Dec 29 testing window: deploys mocks, upgradeable market, factory, flash receiver, and timelock on Sepolia.
/// Usage: forge script script/DeploySepoliaTest.s.sol --rpc-url $SEPOLIA_RPC --broadcast --verify
contract DeploySepoliaTest is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        vm.startBroadcast(deployerPrivateKey);

        // Mocks
        MockERC20 loan = new MockERC20("Sepolia USDC", "sUSDC", 18);
        MockERC20 coll = new MockERC20("Sepolia RWA", "sRWA", 18);
        MockOracle oracle = new MockOracle(1e18);
        InterestRateModel irm = new InterestRateModel(0.02e18, 0.08e18, 0.4e18, 0.8e18);

        // Implementation + proxy market
        MatrixMarketUpgradeable impl = new MatrixMarketUpgradeable();
        bytes memory initData = abi.encodeCall(
            MatrixMarketUpgradeable.initialize,
            (address(loan), address(coll), address(oracle), address(irm), 0.8e18, deployer)
        );
        ERC1967Proxy proxy = new ERC1967Proxy(address(impl), initData);
        MatrixMarketUpgradeable market = MatrixMarketUpgradeable(address(proxy));

        // Factory
        MatrixFactory factory = new MatrixFactory(deployer);

        // Flash receiver
        FlashLoanReceiver receiver = new FlashLoanReceiver();

        // Timelock (1 hour delay for testing)
        MatrixTimelock timelock = new MatrixTimelock(deployer, 3600);

        // Mint some tokens to deployer for testing
        loan.mint(deployer, 100000e18);
        coll.mint(deployer, 100000e18);

        console.log("Loan Token:", address(loan));
        console.log("Collateral Token:", address(coll));
        console.log("Oracle:", address(oracle));
        console.log("IRM:", address(irm));
        console.log("Market Proxy:", address(market));
        console.log("Market Impl:", address(impl));
        console.log("Factory:", address(factory));
        console.log("Flash Receiver:", address(receiver));
        console.log("Timelock:", address(timelock));

        vm.stopBroadcast();
    }
}
