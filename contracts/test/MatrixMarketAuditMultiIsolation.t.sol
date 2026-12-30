// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MatrixFactory} from "../src/MatrixFactory.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockOracle} from "../src/MockOracle.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

contract MatrixMarketAuditMultiIsolationTest is Test {
    MatrixFactory factory;
    MatrixMarketUpgradeable impl;
    MockERC20 loan;
    MockERC20 collA;
    MockERC20 collB;
    MockOracle oracle;
    InterestRateModel irm;

    address owner = address(this);
    address userA = address(0xA);
    address userB = address(0xB);

    function setUp() public {
        loan = new MockERC20("USDC", "USDC", 6);
        collA = new MockERC20("RWA-A", "RWAA", 18);
        collB = new MockERC20("RWA-B", "RWAB", 18);
        oracle = new MockOracle();
        oracle.setPrice(1e18);
        irm = new InterestRateModel();

        impl = new MatrixMarketUpgradeable();
        factory = new MatrixFactory(address(impl), owner);

        loan.mint(userA, 1_000_000e6);
        loan.mint(userB, 1_000_000e6);
        collA.mint(userA, 100e18);
        collB.mint(userB, 100e18);
    }

    function testIsolationBetweenMarkets() public {
        address mA = factory.deployMarketFull(
            address(loan), address(collA), address(oracle), address(irm),
            0.7e18, 0.1e18, 0, 0, 0, 0
        );
        address mB = factory.deployMarketFull(
            address(loan), address(collB), address(oracle), address(irm),
            0.6e18, 0.15e18, 0, 0, 0, 0.85e18
        );

        vm.startPrank(userA);
        loan.approve(mA, type(uint256).max);
        collA.approve(mA, type(uint256).max);
        MatrixMarketUpgradeable(mA).supply(100_000e6);
        MatrixMarketUpgradeable(mA).supplyCollateral(10e18);
        MatrixMarketUpgradeable(mA).borrow(5_000e6);
        vm.stopPrank();

        vm.startPrank(userB);
        loan.approve(mB, type(uint256).max);
        collB.approve(mB, type(uint256).max);
        MatrixMarketUpgradeable(mB).supply(50_000e6);
        MatrixMarketUpgradeable(mB).supplyCollateral(20e18);
        // e-mode allows higher borrow
        MatrixMarketUpgradeable(mB).borrow(15_000e6);
        vm.stopPrank();

        // Isolation: reserves and debt independent
        assertGt(MatrixMarketUpgradeable(mA).protocolReserves(), 0);
        assertEq(MatrixMarketUpgradeable(mB).protocolReserves(), 0); // no interest yet or different

        // Aggregate
        uint256 agg = factory.getAggregateReserves();
        assertEq(agg, MatrixMarketUpgradeable(mA).protocolReserves() + MatrixMarketUpgradeable(mB).protocolReserves());

        // Effective LLTV different
        assertEq(MatrixMarketUpgradeable(mA).getEffectiveLLTV(), 0.7e18);
        assertEq(MatrixMarketUpgradeable(mB).getEffectiveLLTV(), 0.85e18);

        // Health factors independent
        assertGt(MatrixMarketUpgradeable(mA).healthFactor(userA), 1e18);
        assertGt(MatrixMarketUpgradeable(mB).healthFactor(userB), 1e18);
    }

    function testEModeDoesNotLeak() public {
        address m = factory.deployMarketWithEMode(
            address(loan), address(collA), address(oracle), address(irm), 0.7e18, 0.9e18
        );
        address m2 = factory.deployMarket(
            address(loan), address(collB), address(oracle), address(irm), 0.65e18
        );

        assertTrue(MatrixMarketUpgradeable(m).eModeEnabled());
        assertFalse(MatrixMarketUpgradeable(m2).eModeEnabled());

        // Batch views consistent
        ( , , , uint256[] memory eff, bool[] memory modes, , , , , , ) = factory.getAllMarketsFullInfo();
        // Note: order depends on deploy order; check both exist
        bool foundEMode = false;
        for (uint i = 0; i < modes.length; i++) {
            if (modes[i]) foundEMode = true;
        }
        assertTrue(foundEMode);
    }
}
