// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MatrixFactory} from "../src/MatrixFactory.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockOracle} from "../src/MockOracle.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";

contract MatrixMarketAuditAggregateTest is Test {
    MatrixFactory factory;
    MatrixMarketUpgradeable impl;
    MockERC20 loan;
    MockERC20 coll1;
    MockERC20 coll2;
    MockOracle oracle;
    InterestRateModel irm;
    address owner = address(this);
    address user = address(0xBEEF);

    function setUp() public {
        impl = new MatrixMarketUpgradeable();
        factory = new MatrixFactory(address(impl), owner);
        loan = new MockERC20("Loan", "LOAN", 6);
        coll1 = new MockERC20("Coll1", "C1", 18);
        coll2 = new MockERC20("Coll2", "C2", 18);
        oracle = new MockOracle();
        oracle.setPrice(1e18);
        irm = new InterestRateModel();

        loan.mint(user, 1_000_000e6);
        coll1.mint(user, 100e18);
        coll2.mint(user, 100e18);
    }

    function testAggregateReservesAcrossMarkets() public {
        address m1 = factory.deployMarketFull(
            address(loan), address(coll1), address(oracle), address(irm),
            0.7e18, 0.1e18, 0, 0, 0, 0
        );
        address m2 = factory.deployMarketFull(
            address(loan), address(coll2), address(oracle), address(irm),
            0.75e18, 0.15e18, 0, 0, 0, 0.85e18
        );

        vm.startPrank(user);
        loan.approve(m1, type(uint256).max);
        coll1.approve(m1, type(uint256).max);
        MatrixMarketUpgradeable(m1).supply(100_000e6);
        MatrixMarketUpgradeable(m1).supplyCollateral(10e18);
        MatrixMarketUpgradeable(m1).borrow(50_000e6);

        loan.approve(m2, type(uint256).max);
        coll2.approve(m2, type(uint256).max);
        MatrixMarketUpgradeable(m2).supply(200_000e6);
        MatrixMarketUpgradeable(m2).supplyCollateral(20e18);
        MatrixMarketUpgradeable(m2).borrow(80_000e6);
        vm.stopPrank();

        // Accrue some interest
        vm.warp(block.timestamp + 30 days);
        MatrixMarketUpgradeable(m1).accrueInterest();
        MatrixMarketUpgradeable(m2).accrueInterest();

        uint256 r1 = MatrixMarketUpgradeable(m1).protocolReserves();
        uint256 r2 = MatrixMarketUpgradeable(m2).protocolReserves();
        uint256 agg = factory.getAggregateReserves();
        assertEq(agg, r1 + r2);
        assertGt(agg, 0);
    }

    function testMarketsIsolated() public {
        address m1 = factory.deployMarket(address(loan), address(coll1), address(oracle), address(irm), 0.7e18);
        address m2 = factory.deployMarket(address(loan), address(coll2), address(oracle), address(irm), 0.8e18);

        vm.prank(user);
        loan.approve(m1, 10_000e6);
        MatrixMarketUpgradeable(m1).supply(10_000e6);

        assertEq(MatrixMarketUpgradeable(m1).totalSupplyAssets(), 10_000e6);
        assertEq(MatrixMarketUpgradeable(m2).totalSupplyAssets(), 0);
        assertTrue(factory.isMarket(m1));
        assertTrue(factory.isMarket(m2));
    }
}
