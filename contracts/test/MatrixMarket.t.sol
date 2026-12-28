// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarket.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketTest is Test {
    MatrixMarket market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18); // 1:1 price
        // kink 80%, base 0, slope1 ~4% annual, slope2 ~60% annual (per second)
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);
        market = new MatrixMarket(address(loan), address(collateral), address(oracle), address(irm), 0.86e18, address(this));

        loan.mint(alice, 10_000e18);
        loan.mint(bob, 10_000e18);
        collateral.mint(alice, 10_000e18);
        collateral.mint(bob, 10_000e18);

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();

        vm.startPrank(bob);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testSupplyWithdraw() public {
        vm.prank(alice);
        market.supply(100e18);
        assertEq(market.totalSupplyAssets(), 100e18);
        assertEq(market.userSupplyAssets(alice), 100e18);

        vm.prank(alice);
        market.withdraw(40e18);
        assertEq(market.userSupplyAssets(alice), 60e18);
        assertEq(market.totalSupplyAssets(), 60e18);
    }

    function testBorrowRepayHealthy() public {
        vm.prank(alice);
        market.supply(200e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(100e18);

        assertEq(market.userBorrowAssets(alice), 100e18);
        assertTrue(market.healthFactor(alice) > 1e18);

        vm.prank(alice);
        market.repay(40e18);
        assertEq(market.userBorrowAssets(alice), 60e18);
    }

    function testSupplyAndBorrowCaps() public {
        market.setCaps(150e18, 80e18);

        vm.prank(alice);
        market.supply(100e18);

        vm.prank(alice);
        vm.expectRevert("supply cap");
        market.supply(60e18);

        vm.prank(alice);
        market.supplyCollateral(200e18);

        vm.prank(alice);
        market.borrow(70e18);

        vm.prank(alice);
        vm.expectRevert("borrow cap");
        market.borrow(20e18);
    }

    function testLiquidation() public {
        vm.prank(alice);
        market.supply(300e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18); // HF ~ 1.075

        // Drop price to make unhealthy
        oracle.setPrice(0.9e18);

        assertTrue(market.healthFactor(alice) < 1e18);

        uint256 repay = 30e18;
        vm.prank(bob);
        market.liquidate(alice, repay);

        assertLt(market.userBorrowAssets(alice), 80e18);
        assertLt(market.collateralBalance(alice), 100e18);
    }

    function testHealthFactorAndMaxBorrow() public {
        vm.prank(alice);
        market.supplyCollateral(100e18);
        uint256 maxB = market.maxBorrow(alice);
        assertEq(maxB, (100e18 * 1e18 * 0.86e18) / 1e36);

        vm.prank(alice);
        market.supply(200e18);
        vm.prank(alice);
        market.borrow(maxB);

        assertApproxEqAbs(market.healthFactor(alice), 1e18, 1e15);
    }

    function testUtilizationCap() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);

        // 95% util = 95e18
        vm.prank(alice);
        market.borrow(95e18);

        vm.prank(alice);
        vm.expectRevert("utilization cap");
        market.borrow(1e18);
    }

    function testGetRatesAndAnnualized() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(50e18);

        (uint256 bps, uint256 sps) = market.getRates();
        assertGt(bps, 0);
        assertGt(sps, 0);
        assertLt(sps, bps);

        (uint256 bAPY, uint256 sAPY) = market.getAnnualizedRates();
        assertApproxEqAbs(bAPY, bps * 365 days, 1e15);
        assertApproxEqAbs(sAPY, sps * 365 days, 1e15);
    }

    function testDebtCeiling() public {
        market.setDebtCeiling(50e18);
        vm.prank(alice);
        market.supply(200e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);

        vm.prank(alice);
        market.borrow(40e18);

        vm.prank(alice);
        vm.expectRevert("debt ceiling");
        market.borrow(20e18);
    }
}
