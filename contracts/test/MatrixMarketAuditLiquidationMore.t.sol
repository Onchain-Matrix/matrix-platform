// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketAuditLiquidationMoreTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    address liquidator = address(0x1337);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, address(this));

        loan.mint(alice, 10_000_000e18);
        collateral.mint(alice, 10_000_000e18);
        loan.mint(bob, 10_000_000e18);
        collateral.mint(bob, 10_000_000e18);
        loan.mint(liquidator, 10_000_000e18);

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
        vm.startPrank(bob);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
        vm.startPrank(liquidator);
        loan.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testSeizeAccuracyMatchesEstimate() public {
        vm.prank(alice);
        market.supply(2000e18);
        vm.prank(bob);
        market.supplyCollateral(1000e18);
        vm.prank(bob);
        market.borrow(600e18);

        // Drop price to make unhealthy
        oracle.setPrice(0.7e18);
        market.accrueInterest();
        assertLt(market.healthFactor(bob), 1e18);

        uint256 repay = 100e18;
        uint256 expectedSeize = market.estimateSeize(bob, repay);
        uint256 collBefore = market.collateralBalance(bob);

        vm.prank(liquidator);
        market.liquidate(bob, repay);

        assertEq(collBefore - market.collateralBalance(bob), expectedSeize);
    }

    function testCloseFactorSwitchesAtSevereHF() public {
        vm.prank(alice);
        market.supply(5000e18);
        vm.prank(bob);
        market.supplyCollateral(1000e18);
        vm.prank(bob);
        market.borrow(700e18);

        // Mild unhealthy: close factor 50%
        oracle.setPrice(0.85e18);
        uint256 hf = market.healthFactor(bob);
        assertLt(hf, 1e18);
        assertGe(hf, 0.95e18);
        assertEq(market.getCloseFactor(bob), 0.5e18);

        // Severe: 100%
        oracle.setPrice(0.5e18);
        assertLt(market.healthFactor(bob), 0.95e18);
        assertEq(market.getCloseFactor(bob), 1e18);
    }

    function testLiquidationIncentiveBounds() public {
        market.setLiquidationIncentive(1.10e18);
        assertEq(market.liquidationIncentive(), 1.10e18);
        vm.expectRevert("incentive bounds");
        market.setLiquidationIncentive(1.16e18);
        vm.expectRevert("incentive bounds");
        market.setLiquidationIncentive(0.99e18);
    }

    function testSeizeDoesNotExceedCollateral() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(bob);
        market.supplyCollateral(100e18);
        vm.prank(bob);
        market.borrow(50e18);

        oracle.setPrice(0.1e18); // very low
        uint256 maxRepay = (market.userBorrowAssets(bob) * market.getCloseFactor(bob)) / 1e18;
        uint256 seize = market.estimateSeize(bob, maxRepay);
        assertLe(seize, market.collateralBalance(bob));
    }

    function testFuzzSeizePositiveForUnhealthy(uint256 priceDrop) public {
        priceDrop = bound(priceDrop, 1e16, 5e17); // 0.01 to 0.5
        vm.prank(alice);
        market.supply(2000e18);
        vm.prank(bob);
        market.supplyCollateral(1000e18);
        vm.prank(bob);
        market.borrow(500e18);

        oracle.setPrice(1e18 - priceDrop);
        if (market.healthFactor(bob) < 1e18) {
            uint256 seize = market.estimateSeize(bob, 10e18);
            assertGt(seize, 0);
        }
    }
}
