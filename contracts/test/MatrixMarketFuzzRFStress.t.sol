// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

/**
 * @title MatrixMarketFuzzRFStress
 * @notice Audit-oriented fuzz tests focusing on reserve factor changes,
 *         e-mode interactions, and solvency under stress. Complements existing fuzz suites.
 */
contract MatrixMarketFuzzRFStress is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);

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

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();

        vm.startPrank(bob);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testFuzz_RFChangeDoesNotBreakHF(uint256 rf, uint256 dt) public {
        rf = bound(rf, 0, 0.5e18);
        dt = bound(dt, 1 hours, 14 days);

        vm.prank(alice);
        market.supply(5000e18);
        vm.prank(alice);
        market.supplyCollateral(4000e18);
        vm.prank(alice);
        market.borrow(2000e18);

        uint256 hfBefore = market.healthFactor(alice);
        market.setReserveFactor(rf);

        vm.warp(block.timestamp + dt);
        market.accrueInterest();

        // HF should remain healthy (interest increases debt but coll is fixed; we stay under LLTV)
        assertTrue(market.healthFactor(alice) >= 1e18);
        // Reserves should have grown if RF > 0 and interest accrued
        if (rf > 0 && dt > 0) {
            assertGt(market.protocolReserves(), 0);
        }
    }

    function testFuzz_EModeWithHighRFStillIncreasesCapacity(uint256 eModeLLTV, uint256 rf) public {
        eModeLLTV = bound(eModeLLTV, 0.81e18, 0.95e18);
        rf = bound(rf, 0, 0.4e18);

        vm.prank(alice);
        market.supply(10000e18);
        vm.prank(alice);
        market.supplyCollateral(5000e18);

        uint256 maxBase = market.maxBorrow(alice);
        market.setEMode(eModeLLTV);
        market.setReserveFactor(rf);

        uint256 maxE = market.maxBorrow(alice);
        assertGt(maxE, maxBase);
        assertEq(market.getEffectiveLLTV(), eModeLLTV);
        assertEq(market.reserveFactor(), rf);
    }

    function testFuzz_LiquidationUnderEModeAndRF(uint256 repayAmt) public {
        // Setup e-mode market with activity
        market.setEMode(0.90e18);
        market.setReserveFactor(0.15e18);

        vm.prank(alice);
        market.supply(8000e18);
        vm.prank(alice);
        market.supplyCollateral(3000e18);
        vm.prank(alice);
        market.borrow(2000e18);

        // Drop price to make unhealthy
        oracle.setPrice(0.5e18);
        assertLt(market.healthFactor(alice), 1e18);

        repayAmt = bound(repayAmt, 1e18, 1000e18);
        uint256 maxRepay = (market.userBorrowAssets(alice) * market.getCloseFactor(alice)) / 1e18;
        if (repayAmt > maxRepay) repayAmt = maxRepay;
        if (repayAmt == 0) return;

        uint256 collBefore = market.collateralBalance(alice);
        vm.prank(bob);
        market.liquidate(alice, repayAmt);

        assertLt(market.collateralBalance(alice), collBefore);
        assertLt(market.userBorrowAssets(alice), 2000e18);
    }

    function testFuzz_SupplyRateRespectsRF(uint256 util, uint256 rf) public {
        util = bound(util, 0, 0.95e18);
        rf = bound(rf, 0, 0.5e18);

        market.setReserveFactor(rf);
        (uint256 br, uint256 sr) = market.getRatesAtUtilization(util);

        // Supply rate should be <= borrow rate * util * (1 - rf)
        uint256 expectedMax = (br * util * (1e18 - rf)) / (1e18 * 1e18);
        assertLe(sr, expectedMax + 1); // +1 for rounding
    }
}
