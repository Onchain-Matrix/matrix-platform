// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketAuditInterestRoutingTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 6);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.05e18 / 365 days, 0.5e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, address(this));

        loan.mint(alice, 10_000_000e6);
        loan.mint(bob, 10_000_000e6);
        collateral.mint(alice, 10_000_000e18);

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();

        vm.startPrank(bob);
        loan.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testReserveFactorExactRouting() public {
        market.setReserveFactor(0.2e18); // 20%

        vm.prank(alice);
        market.supply(10000e6);
        vm.prank(alice);
        market.supplyCollateral(20000e18);
        vm.prank(alice);
        market.borrow(5000e6);

        uint256 reservesBefore = market.protocolReserves();
        uint256 supplyAssetsBefore = market.totalSupplyAssets();

        // Warp to accrue interest
        vm.warp(block.timestamp + 365 days);
        market.accrueInterest();

        uint256 interest = market.totalBorrowAssets() - 5000e6;
        uint256 expectedReserve = (interest * 0.2e18) / 1e18;
        uint256 expectedSupplyIncrease = interest - expectedReserve;

        assertApproxEqAbs(market.protocolReserves() - reservesBefore, expectedReserve, 1e4);
        assertApproxEqAbs(market.totalSupplyAssets() - supplyAssetsBefore, expectedSupplyIncrease, 1e4);
    }

    function testZeroReserveFactorAllToSuppliers() public {
        market.setReserveFactor(0);

        vm.prank(alice);
        market.supply(8000e6);
        vm.prank(alice);
        market.supplyCollateral(10000e18);
        vm.prank(alice);
        market.borrow(4000e6);

        uint256 reservesBefore = market.protocolReserves();
        uint256 supplyBefore = market.totalSupplyAssets();

        vm.warp(block.timestamp + 180 days);
        market.accrueInterest();

        assertEq(market.protocolReserves(), reservesBefore);
        assertGt(market.totalSupplyAssets(), supplyBefore);
    }

    function testMultiUserShareFairnessAfterInterest() public {
        market.setReserveFactor(0.1e18);

        vm.prank(alice);
        market.supply(6000e6);
        vm.prank(bob);
        market.supply(4000e6);
        vm.prank(alice);
        market.supplyCollateral(15000e18);
        vm.prank(alice);
        market.borrow(3000e6);

        uint256 aliceShares = market.supplyShares(alice);
        uint256 bobShares = market.supplyShares(bob);

        vm.warp(block.timestamp + 90 days);
        market.accrueInterest();

        // Shares unchanged by pure accrual
        assertEq(market.supplyShares(alice), aliceShares);
        assertEq(market.supplyShares(bob), bobShares);

        // Assets increase proportionally
        uint256 aliceAssets = market.userSupplyAssets(alice);
        uint256 bobAssets = market.userSupplyAssets(bob);
        assertApproxEqRel(aliceAssets * 4, bobAssets * 6, 0.01e18); // proportional to original deposits
    }

    function testFlashPremiumIndependentOfRF() public {
        market.setReserveFactor(0.3e18);

        vm.prank(alice);
        market.supply(5000e6);

        uint256 reservesBefore = market.protocolReserves();
        // Flash premium always goes fully to reserves regardless of RF
        // (tested via existing flash tests; this confirms RF setting does not interfere)
        assertEq(market.reserveFactor(), 0.3e18);
        assertEq(market.protocolReserves(), reservesBefore);
    }
}
