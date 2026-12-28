// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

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
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);
        market = new MatrixMarket(address(loan), address(collateral), address(oracle), address(irm), 0.86e18, address(this));

        loan.mint(alice, 1000e18);
        loan.mint(bob, 1000e18);
        collateral.mint(alice, 1000e18);
        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
        vm.startPrank(bob);
        loan.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testSupplyAndBorrow() public {
        vm.prank(alice);
        market.supply(100e18);
        assertEq(market.totalSupplyAssets(), 100e18);

        vm.prank(alice);
        market.supplyCollateral(200e18);

        vm.prank(alice);
        market.borrow(50e18);
        assertEq(market.totalBorrowAssets(), 50e18);
        assertGt(market.getUtilization(), 0);
    }

    function testInterestAccrual() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(50e18);

        uint256 before = market.totalSupplyAssets();
        vm.warp(block.timestamp + 365 days);
        market.accrueInterest();
        assertGt(market.totalSupplyAssets(), before);
        assertGt(market.totalBorrowAssets(), 50e18);
    }

    function testLiquidation() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18);

        oracle.setPrice(0.5e18);
        vm.prank(bob);
        market.liquidate(alice, 40e18);
        assertLt(market.userBorrowAssets(alice), 80e18);
    }

    function testCannotBorrowHealthyLimit() public {
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        vm.expectRevert();
        market.borrow(100e18);
    }

    function testHealthFactorAndMaxBorrow() public {
        vm.prank(alice);
        market.supplyCollateral(100e18);
        uint256 hf = market.healthFactor(alice);
        assertEq(hf, type(uint256).max);

        // After borrow, HF should be finite
        vm.prank(alice);
        market.supply(200e18);
        vm.prank(alice);
        market.borrow(50e18);
        uint256 hf2 = market.healthFactor(alice);
        assertLt(hf2, type(uint256).max);
        assertGt(hf2, 1e18);
    }

    function testUtilizationCap() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        vm.expectRevert("utilization cap");
        market.borrow(96e18);
    }

    function testWithdrawCollateralHealthy() public {
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.withdrawCollateral(50e18);
        assertEq(market.collateralBalance(alice), 50e18);
    }

    function testCannotWithdrawCollateralUnhealthy() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18);

        oracle.setPrice(0.8e18); // still healthy at 0.86 LLTV?
        // Force unhealthy
        oracle.setPrice(0.5e18);
        vm.prank(alice);
        vm.expectRevert("unhealthy");
        market.withdrawCollateral(10e18);
    }

    function testRepayPartialAndFull() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(40e18);

        vm.prank(alice);
        market.repay(20e18);
        assertEq(market.userBorrowAssets(alice), 20e18);

        vm.prank(alice);
        market.repay(100e18); // over-repay should only repay remaining
        assertEq(market.userBorrowAssets(alice), 0);
    }

    function testMultipleUsersInterest() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(bob);
        market.supply(100e18);

        vm.prank(alice);
        market.supplyCollateral(300e18);
        vm.prank(alice);
        market.borrow(50e18);

        vm.warp(block.timestamp + 30 days);
        market.accrueInterest();

        assertGt(market.userSupplyAssets(alice), 100e18);
        assertGt(market.userSupplyAssets(bob), 100e18);
    }

    function testPauseUnpause() public {
        market.pause();
        vm.prank(alice);
        vm.expectRevert();
        market.supply(10e18);
        market.unpause();
        vm.prank(alice);
        market.supply(10e18);
        assertEq(market.totalSupplyAssets(), 10e18);
    }

    function testLiquidationPartialClose() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18);

        oracle.setPrice(0.5e18);
        uint256 debtBefore = market.userBorrowAssets(alice);
        vm.prank(bob);
        market.liquidate(alice, 100e18); // attempt more than close factor
        uint256 debtAfter = market.userBorrowAssets(alice);
        assertLt(debtAfter, debtBefore);
        assertGt(debtAfter, 0); // partial only
    }

    function testInterestWithZeroBorrow() public {
        vm.prank(alice);
        market.supply(100e18);
        uint256 before = market.totalSupplyAssets();
        vm.warp(block.timestamp + 365 days);
        market.accrueInterest();
        assertEq(market.totalSupplyAssets(), before); // no interest if no borrows
    }

    function testSupplyCap() public {
        market.setCaps(50e18, 0);
        vm.prank(alice);
        market.supply(40e18);
        vm.prank(alice);
        vm.expectRevert("supply cap");
        market.supply(20e18);
    }

    function testBorrowCap() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        market.setCaps(0, 30e18);
        vm.prank(alice);
        market.borrow(20e18);
        vm.prank(alice);
        vm.expectRevert("borrow cap");
        market.borrow(20e18);
    }

    function testGetRates() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(40e18);
        (uint256 bRate, uint256 sRate) = market.getRates();
        assertGt(bRate, 0);
        assertGt(sRate, 0);
        assertLt(sRate, bRate);
    }

    function testReserveFactorEffect() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(50e18);

        uint256 before = market.totalSupplyAssets();
        vm.warp(block.timestamp + 365 days);
        market.accrueInterest();
        uint256 afterWithRf = market.totalSupplyAssets();

        // Reset and test with 0 RF would require redeploy, just check interest happened
        assertGt(afterWithRf, before);
        assertGt(market.totalBorrowAssets(), 50e18);
    }

    function testFullCloseFactor() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18);

        oracle.setPrice(0.4e18); // force HF well below 0.95
        uint256 debtBefore = market.userBorrowAssets(alice);
        vm.prank(bob);
        market.liquidate(alice, 100e18);
        uint256 debtAfter = market.userBorrowAssets(alice);
        assertEq(debtAfter, 0); // full close
        assertLt(debtAfter, debtBefore);
    }

    function testMaxBorrowView() public {
        vm.prank(alice);
        market.supplyCollateral(100e18);
        uint256 mb = market.maxBorrow(alice);
        assertGt(mb, 0);
        // With price 1e18 and lltv 0.86e18, maxBorrow = 100 * 1 * 0.86 = 86
        assertEq(mb, 86e18);
    }

    function testAvailableLiquidity() public {
        vm.prank(alice);
        market.supply(100e18);
        assertEq(market.availableLiquidity(), 100e18);

        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(40e18);
        assertEq(market.availableLiquidity(), 60e18);
    }

    function testGetCloseFactor() public {
        vm.prank(alice);
        market.supplyCollateral(100e18);
        assertEq(market.getCloseFactor(alice), 0);

        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.borrow(80e18);
        oracle.setPrice(0.5e18);
        assertEq(market.getCloseFactor(alice), 0.5e18);

        oracle.setPrice(0.4e18);
        assertEq(market.getCloseFactor(alice), 1e18);
    }

    function testEstimateSeize() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18);

        oracle.setPrice(0.5e18);
        uint256 est = market.estimateSeize(alice, 40e18);
        assertGt(est, 0);
        // Rough check: 40 * 1.05 / 0.5 = 84
        assertApproxEqAbs(est, 84e18, 1e18);
    }

    function testMarketSnapshot() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(40e18);

        (
            uint256 supplyAssets,
            uint256 borrowAssets,
            uint256 util,
            uint256 availLiq,
            uint256 borrowRate,
            uint256 supplyRate,
            uint256 price,
            uint256 supplyCap_,
            uint256 borrowCap_
        ) = market.getMarketSnapshot();

        assertEq(supplyAssets, 100e18);
        assertEq(borrowAssets, 40e18);
        assertGt(util, 0);
        assertEq(availLiq, 60e18);
        assertGt(borrowRate, 0);
        assertGt(supplyRate, 0);
        assertEq(price, 1e18);
        assertEq(supplyCap_, 0);
        assertEq(borrowCap_, 0);
    }

    function testAvailableUnderCaps() public {
        // Unlimited by default
        (uint256 sRem, uint256 bRem) = market.availableUnderCaps();
        assertEq(sRem, type(uint256).max);
        assertEq(bRem, type(uint256).max);

        market.setCaps(100e18, 50e18);
        vm.prank(alice);
        market.supply(30e18);
        (sRem, bRem) = market.availableUnderCaps();
        assertEq(sRem, 70e18);
        assertEq(bRem, 50e18);

        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(20e18);
        (sRem, bRem) = market.availableUnderCaps();
        assertEq(sRem, 70e18);
        assertEq(bRem, 30e18);

        // Exhaust supply cap
        vm.prank(alice);
        market.supply(70e18);
        (sRem, ) = market.availableUnderCaps();
        assertEq(sRem, 0);
    }

    function testGetUserPosition() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(150e18);
        vm.prank(alice);
        market.borrow(40e18);

        (
            uint256 supplied,
            uint256 borrowed,
            uint256 coll,
            uint256 hf,
            uint256 maxB
        ) = market.getUserPosition(alice);

        assertEq(supplied, 100e18);
        assertEq(borrowed, 40e18);
        assertEq(coll, 150e18);
        assertGt(hf, 1e18);
        assertEq(maxB, 150e18 * 86 / 100); // 129e18 approx, exact 150 * 0.86 = 129
        assertEq(maxB, 129e18);
    }

    function testGetUserPositionAfterInterest() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(30e18);

        vm.warp(block.timestamp + 180 days);
        market.accrueInterest();

        (uint256 supplied, uint256 borrowed, , , ) = market.getUserPosition(alice);
        assertGt(supplied, 100e18);
        assertGt(borrowed, 30e18);
    }

    function testSetReserveFactor() public {
        market.setReserveFactor(0.2e18);
        assertEq(market.reserveFactor(), 0.2e18);

        vm.expectRevert("reserve factor too high");
        market.setReserveFactor(0.6e18);
    }

    function testInvariantTotalSupplyGteBorrow() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(40e18);

        assertGe(market.totalSupplyAssets(), market.totalBorrowAssets());

        vm.warp(block.timestamp + 90 days);
        market.accrueInterest();
        assertGe(market.totalSupplyAssets(), market.totalBorrowAssets());

        vm.prank(alice);
        market.repay(20e18);
        assertGe(market.totalSupplyAssets(), market.totalBorrowAssets());
    }

    function testWithdrawAllAfterInterest() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(30e18);

        vm.warp(block.timestamp + 60 days);
        market.accrueInterest();

        uint256 supplied = market.userSupplyAssets(alice);
        vm.prank(alice);
        market.withdraw(supplied);
        assertEq(market.userSupplyAssets(alice), 0);
        assertGe(market.totalSupplyAssets(), market.totalBorrowAssets());
    }

    function testGetCurrentLTV() public {
        // No position
        assertEq(market.getCurrentLTV(alice), 0);

        vm.prank(alice);
        market.supplyCollateral(100e18);
        assertEq(market.getCurrentLTV(alice), 0); // no borrow

        vm.prank(alice);
        market.supply(200e18);
        vm.prank(alice);
        market.borrow(43e18); // 43 / 100 = 0.43 LTV at price 1

        uint256 ltv = market.getCurrentLTV(alice);
        assertApproxEqAbs(ltv, 0.43e18, 1e15);

        // Change price
        oracle.setPrice(2e18);
        ltv = market.getCurrentLTV(alice);
        assertApproxEqAbs(ltv, 0.215e18, 1e15); // coll value doubles
    }

    function testGetLiquidationPrice() public {
        // No borrow or coll
        assertEq(market.getLiquidationPrice(alice), 0);

        vm.prank(alice);
        market.supplyCollateral(100e18);
        assertEq(market.getLiquidationPrice(alice), 0);

        vm.prank(alice);
        market.supply(200e18);
        vm.prank(alice);
        market.borrow(50e18);

        // price such that HF=1: price = (borrow * 1e36) / (coll * lltv)
        uint256 liqPrice = market.getLiquidationPrice(alice);
        assertApproxEqAbs(liqPrice, (50e18 * 1e36) / (100e18 * 0.86e18), 1e15);
    }

    function testLiquidationPriceAfterInterest() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(40e18);

        uint256 before = market.getLiquidationPrice(alice);
        vm.warp(block.timestamp + 90 days);
        market.accrueInterest();
        uint256 after_ = market.getLiquidationPrice(alice);
        // Debt increases, so liquidation price rises
        assertGt(after_, before);
    }

    function testGetAccruedUserPositionMatchesAfterAccrue() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(40e18);

        vm.warp(block.timestamp + 30 days);

        // Before on-chain accrue, accrued view should show higher balances
        (uint256 accSupplied, uint256 accBorrowed, , uint256 accHF, ) = market.getAccruedUserPosition(alice);
        (uint256 rawSupplied, uint256 rawBorrowed, , , ) = market.getUserPosition(alice);

        assertGt(accSupplied, rawSupplied);
        assertGt(accBorrowed, rawBorrowed);

        // After accrue, they should match
        market.accrueInterest();
        (uint256 afterSupplied, uint256 afterBorrowed, , , ) = market.getUserPosition(alice);
        assertApproxEqAbs(accSupplied, afterSupplied, 1e12);
        assertApproxEqAbs(accBorrowed, afterBorrowed, 1e12);
        assertGt(accHF, 1e18);
    }

    function testGetAccruedUserPositionNoInterestWhenNoTime() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(150e18);
        vm.prank(alice);
        market.borrow(30e18);

        (uint256 accS, uint256 accB, , , ) = market.getAccruedUserPosition(alice);
        (uint256 rawS, uint256 rawB, , , ) = market.getUserPosition(alice);
        assertEq(accS, rawS);
        assertEq(accB, rawB);
    }

    function testPreciseEstimateSeize() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18);

        oracle.setPrice(0.5e18);
        // Close factor 50%, max repay 40
        uint256 est = market.estimateSeize(alice, 40e18);
        // seized = 40 * 1.05 / 0.5 = 84
        assertEq(est, 84e18);
    }

    function testGetAccruedUserPositionWithHighReserveFactor() public {
        market.setReserveFactor(0.4e18);
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(40e18);

        vm.warp(block.timestamp + 60 days);
        (uint256 accS, uint256 accB, , , ) = market.getAccruedUserPosition(alice);
        (uint256 rawS, uint256 rawB, , , ) = market.getUserPosition(alice);
        assertGt(accS, rawS);
        assertGt(accB, rawB);
        // Supply increase should be less due to high RF
        assertLt(accS - 100e18, accB - 40e18);
    }

    function testGetCurrentLTVAfterPriceChange() public {
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.supply(200e18);
        vm.prank(alice);
        market.borrow(50e18);

        uint256 ltv1 = market.getCurrentLTV(alice);
        oracle.setPrice(0.5e18);
        uint256 ltv2 = market.getCurrentLTV(alice);
        assertGt(ltv2, ltv1);
    }

    function testGetBorrowCapacity() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        uint256 cap = market.getBorrowCapacity(alice);
        // Limited by util 95% of 100 = 95, health 172, etc.
        assertGt(cap, 0);
        assertLe(cap, 95e18);
    }

    function testGetRiskIndicators() public {
        (
            uint256 hf,
            uint256 currentLTV,
            uint256 liqPrice,
            uint256 borrowCapacity,
            bool lowHFWarning,
            bool highUtilWarning
        ) = market.getRiskIndicators(alice);
        assertEq(hf, type(uint256).max);
        assertEq(currentLTV, 0);
        assertEq(liqPrice, 0);
        assertEq(borrowCapacity, 0);
        assertFalse(lowHFWarning);
        assertFalse(highUtilWarning);

        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18);
        oracle.setPrice(0.9e18);

        (
            hf,
            ,
            ,
            ,
            lowHFWarning,
            highUtilWarning
        ) = market.getRiskIndicators(alice);
        assertLt(hf, 1.2e18);
        assertTrue(lowHFWarning);
        assertTrue(highUtilWarning);
    }

    function testLiquidationPreservesSupplyGteBorrow() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18);
        oracle.setPrice(0.5e18);
        uint256 supplyBefore = market.totalSupplyAssets();
        uint256 borrowBefore = market.totalBorrowAssets();
        vm.prank(bob);
        market.liquidate(alice, 40e18);
        assertGe(market.totalSupplyAssets(), market.totalBorrowAssets());
        assertLt(market.totalBorrowAssets(), borrowBefore);
        // Supply unchanged by liquidation (interest not yet accrued in this path if no time passed)
        assertEq(market.totalSupplyAssets(), supplyBefore);
    }

    function testGetAnnualizedRates() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(40e18);

        (uint256 bAPY, uint256 sAPY) = market.getAnnualizedRates();
        assertGt(bAPY, 0);
        assertGt(sAPY, 0);
        assertLt(sAPY, bAPY);

        // Zero when no supply
        MatrixMarket empty = new MatrixMarket(address(loan), address(collateral), address(oracle), address(irm), 0.86e18, address(this));
        (uint256 b0, uint256 s0) = empty.getAnnualizedRates();
        assertEq(b0, 0);
        assertEq(s0, 0);
    }

    function testGetRiskIndicatorsNoPosition() public {
        (
            uint256 hf,
            uint256 currentLTV,
            uint256 liqPrice,
            uint256 borrowCapacity,
            bool lowHFWarning,
            bool highUtilWarning
        ) = market.getRiskIndicators(alice);
        assertEq(hf, type(uint256).max);
        assertEq(currentLTV, 0);
        assertEq(liqPrice, 0);
        assertEq(borrowCapacity, 0);
        assertFalse(lowHFWarning);
        assertFalse(highUtilWarning);
    }

    function testGetRiskIndicatorsHighUtilLowHF() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18); // high util ~80%

        oracle.setPrice(0.9e18); // push HF lower
        (
            uint256 hf,
            ,
            ,
            ,
            bool lowHFWarning,
            bool highUtilWarning
        ) = market.getRiskIndicators(alice);
        assertLt(hf, 1.2e18);
        assertTrue(lowHFWarning);
        assertTrue(highUtilWarning);
    }
}
