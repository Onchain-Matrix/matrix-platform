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
/// @notice One-shot script for Dec 29 testing window: deploys mocks, upgradeable market, factory (with multi-market support), flash receiver, and timelock on Sepolia.
/// Deploys a second market via factory.deployMarketFull for e-mode / correlated testing.
/// Usage: forge script script/DeploySepoliaTest.s.sol --rpc-url $SEPOLIA_RPC --broadcast --verify
contract DeploySepoliaTest is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        vm.startBroadcast(deployerPrivateKey);

        // Mocks
        MockERC20 loan = new MockERC20("Sepolia USDC", "sUSDC", 18);
        MockERC20 coll = new MockERC20("Sepolia RWA", "sRWA", 18);
        MockERC20 coll2 = new MockERC20("Sepolia RWA2", "sRWA2", 18); // for second market
        MockOracle oracle = new MockOracle(1e18);
        InterestRateModel irm = new InterestRateModel(0.02e18, 0.08e18, 0.4e18, 0.8e18);

        // Implementation
        MatrixMarketUpgradeable impl = new MatrixMarketUpgradeable();

        // Primary market proxy
        bytes memory initData = abi.encodeCall(
            MatrixMarketUpgradeable.initialize,
            (address(loan), address(coll), address(oracle), address(irm), 0.8e18, deployer)
        );
        ERC1967Proxy proxy = new ERC1967Proxy(address(impl), initData);
        MatrixMarketUpgradeable market = MatrixMarketUpgradeable(address(proxy));

        // Factory (correct constructor: implementation + owner)
        MatrixFactory factory = new MatrixFactory(address(impl), deployer);

        // Second market via factory.deployMarketFull (with e-mode for correlated testing)
        address market2 = factory.deployMarketFull(
            address(loan),
            address(coll2),
            address(oracle),
            address(irm),
            0.75e18, // base LLTV
            0.12e18, // RF 12%
            0, 0, 0, // no caps/ceiling
            0.90e18  // e-mode LLTV
        );

        // Flash receiver
        FlashLoanReceiver receiver = new FlashLoanReceiver();

        // Timelock (default 2d delay; set to 1h for testing)
        MatrixTimelock timelock = new MatrixTimelock(deployer);
        timelock.setDelay(1 hours);

        // Mint some tokens to deployer for testing
        loan.mint(deployer, 100000e18);
        coll.mint(deployer, 100000e18);
        coll2.mint(deployer, 100000e18);

        console.log("Loan Token:", address(loan));
        console.log("Collateral Token:", address(coll));
        console.log("Collateral2 Token:", address(coll2));
        console.log("Oracle:", address(oracle));
        console.log("IRM:", address(irm));
        console.log("Market Proxy:", address(market));
        console.log("Market2 (factory + e-mode):", market2);
        console.log("Market Impl:", address(impl));
        console.log("Factory:", address(factory));
        console.log("Flash Receiver:", address(receiver));
        console.log("Timelock (1h delay):", address(timelock));

        vm.stopBroadcast();
    }
}
