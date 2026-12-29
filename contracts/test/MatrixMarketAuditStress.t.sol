// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketAuditStressTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    address charlie = address(0xC0C0);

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
        loan.mint(charlie, 10_000_000e18);

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
        vm.startPrank(bob);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
        vm.startPrank(charlie);
        loan.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testStress_ZeroReserveFactorInterestToSuppliers() public {
        market.setReserveFactor(0);
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(2000e18);
        vm.prank(alice);
        market.borrow(500e18);

        vm.warp(block.timestamp + 365 days);
        market.accrueInterest();

        // All interest should go to suppliers (index growth), reserves stay 0
        assertEq(market.protocolReserves(), 0);
        assertGt(market.totalSupplyAssets(), 1000e18);
        assertGt(market.userSupplyAssets(alice), 1000e18);
    }

    function testStress_ReserveWithdrawalUnderHighUtilization() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(2000e18);
        vm.prank(alice);
        market.borrow(900e18); // high util ~90%

        vm.warp(block.timestamp + 30 days);
        market.accrueInterest();

        uint256 reserves = market.protocolReserves();
        assertGt(reserves, 0);

        // Withdraw only what liquidity allows
        uint256 liq = market.availableLiquidity();
        uint256 toWithdraw = reserves > liq ? liq : reserves;
        if (toWithdraw > 0) {
            market.withdrawReserves(address(this), toWithdraw);
            assertEq(market.protocolReserves(), reserves - toWithdraw);
        }
    }

    function testStress_MultiUserShareFairnessAfterInterest() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(bob);
        market.supply(2000e18);

        vm.prank(alice);
        market.supplyCollateral(5000e18);
        vm.prank(alice);
        market.borrow(800e18);

        vm.warp(block.timestamp + 180 days);
        market.accrueInterest();

        uint256 aliceSupply = market.userSupplyAssets(alice);
        uint256 bobSupply = market.userSupplyAssets(bob);
        // Bob supplied 2x, should have ~2x assets after proportional interest
        assertApproxEqRel(bobSupply, aliceSupply * 2, 0.01e18); // 1% tolerance
    }

    function testStress_FullCloseFactorAndSeizeBounds() public {
        vm.prank(alice);
        market.supply(2000e18);
        vm.prank(bob);
        market.supplyCollateral(1000e18);
        vm.prank(bob);
        market.borrow(700e18);

        oracle.setPrice(0.6e18); // severe undercollateralized
        assertLt(market.healthFactor(bob), 0.95e18);
        assertEq(market.getCloseFactor(bob), 1e18);

        uint256 debt = market.userBorrowAssets(bob);
        uint256 seized = market.estimateSeize(bob, debt);
        assertLe(seized, market.collateralBalance(bob));

        vm.prank(alice);
        market.liquidate(bob, debt);
        assertEq(market.userBorrowAssets(bob), 0);
        assertEq(market.collateralBalance(bob), 0);
    }

    function testStress_UtilizationCapExactEnforcement() public {
        vm.prank(alice);
        market.supply(1000e18);
        uint256 maxByUtil = (1000e18 * 0.95e18) / 1e18;

        vm.prank(alice);
        market.supplyCollateral(5000e18);
        vm.prank(alice);
        market.borrow(maxByUtil);

        vm.prank(alice);
        vm.expectRevert("utilization cap");
        market.borrow(1);
    }
}
