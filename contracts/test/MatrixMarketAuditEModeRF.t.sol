// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketAuditEModeRFTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);
    address owner = address(this);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, owner);

        loan.mint(alice, 100000e18);
        collateral.mint(alice, 100000e18);
        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testReserveFactorAccruesUnderEMode() public {
        market.setEMode(0.90e18);
        assertTrue(market.eModeEnabled());

        vm.prank(alice);
        market.supply(10000e18);
        vm.prank(alice);
        market.supplyCollateral(10000e18);
        vm.prank(alice);
        market.borrow(5000e18);

        uint256 reservesBefore = market.protocolReserves();
        uint256 supplyBefore = market.totalSupplyAssets();

        // Warp 1 day
        vm.warp(block.timestamp + 1 days);
        market.accrueInterest();

        uint256 reservesAfter = market.protocolReserves();
        uint256 supplyAfter = market.totalSupplyAssets();

        assertGt(reservesAfter, reservesBefore, "reserves should increase");
        assertGt(supplyAfter, supplyBefore, "supply should increase by supply share");
        // RF is 10%, so reserves roughly 10% of interest
        assertApproxEqRel(reservesAfter - reservesBefore, (supplyAfter - supplyBefore) * 10 / 90, 0.01e18);
    }

    function testEModeDoesNotAffectReserveRouting() public {
        // Supply and borrow without e-mode
        vm.prank(alice);
        market.supply(10000e18);
        vm.prank(alice);
        market.supplyCollateral(10000e18);
        vm.prank(alice);
        market.borrow(4000e18);

        vm.warp(block.timestamp + 1 days);
        market.accrueInterest();
        uint256 reservesNoE = market.protocolReserves();

        // Reset and do with e-mode (higher capacity but same borrow amount)
        // For simplicity, just enable e-mode and continue; interest rate depends on util which is same
        market.setEMode(0.90e18);
        uint256 reservesWithE = market.protocolReserves();
        assertEq(reservesWithE, reservesNoE, "enabling e-mode does not change existing reserves");

        // Further accrual still routes correctly
        vm.warp(block.timestamp + 1 days);
        market.accrueInterest();
        assertGt(market.protocolReserves(), reservesWithE);
    }

    function testHigherLLTVAllowsMoreBorrowButSameRF() public {
        market.setReserveFactor(0.15e18); // 15%
        market.setEMode(0.92e18);

        vm.prank(alice);
        market.supply(10000e18);
        vm.prank(alice);
        market.supplyCollateral(10000e18);

        uint256 maxB = market.maxBorrow(alice);
        assertApproxEqAbs(maxB, 9200e18, 1e18);

        vm.prank(alice);
        market.borrow(9000e18);

        vm.warp(block.timestamp + 12 hours);
        market.accrueInterest();
        assertGt(market.protocolReserves(), 0);
    }
}
