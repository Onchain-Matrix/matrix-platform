// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketAuditIsolationTest is Test {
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
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, address(this));

        loan.mint(alice, 10_000_000e6);
        loan.mint(bob, 10_000_000e6);
        collateral.mint(alice, 10_000_000e18);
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

    function testDebtCeilingBindsAvailableToBorrow() public {
        vm.prank(alice);
        market.supply(5000e6);
        vm.prank(alice);
        market.supplyCollateral(10000e18);

        market.setDebtCeiling(1000e6);

        uint256 avail = market.getAvailableToBorrow(alice);
        assertLe(avail, 1000e6);
        assertEq(market.availableUnderDebtCeiling(), 1000e6);

        vm.prank(alice);
        market.borrow(800e6);

        uint256 remaining = market.availableUnderDebtCeiling();
        assertEq(remaining, 200e6);
        assertLe(market.getAvailableToBorrow(alice), 200e6);
    }

    function testMultiUserIsolationCeiling() public {
        vm.prank(alice);
        market.supply(10000e6);
        vm.prank(alice);
        market.supplyCollateral(5000e18);
        vm.prank(bob);
        market.supplyCollateral(5000e18);

        market.setDebtCeiling(2000e6);

        vm.prank(alice);
        market.borrow(1200e6);

        uint256 bobAvail = market.getAvailableToBorrow(bob);
        assertLe(bobAvail, 800e6);

        // Bob can only take remaining under ceiling even if HF allows more
        vm.prank(bob);
        market.borrow(700e6);
        assertLe(market.totalBorrowAssets(), 2000e6);
    }

    function testEModeWithDebtCeiling() public {
        market.setEMode(0.90e18);
        market.setDebtCeiling(500e6);

        vm.prank(alice);
        market.supply(2000e6);
        vm.prank(alice);
        market.supplyCollateral(1000e18);

        // Higher LLTV would allow more, but ceiling binds
        uint256 avail = market.getAvailableToBorrow(alice);
        assertLe(avail, 500e6);

        vm.prank(alice);
        market.borrow(400e6);
        assertLt(market.healthFactor(alice), type(uint256).max);
        assertLe(market.totalBorrowAssets(), 500e6);
    }

    function testFuzzCeilingNeverExceeded(uint256 ceiling, uint256 borrowAmt) public {
        ceiling = bound(ceiling, 100e6, 5000e6);
        borrowAmt = bound(borrowAmt, 1e6, ceiling);

        market.setDebtCeiling(ceiling);

        vm.prank(alice);
        market.supply(ceiling * 2);
        vm.prank(alice);
        market.supplyCollateral(ceiling * 3);

        uint256 avail = market.getAvailableToBorrow(alice);
        assertLe(avail, ceiling);

        if (avail > 0) {
            uint256 toBorrow = avail > borrowAmt ? borrowAmt : avail;
            vm.prank(alice);
            market.borrow(toBorrow);
            assertLe(market.totalBorrowAssets(), ceiling);
        }
    }

    function testZeroCeilingMeansUnlimited() public {
        assertEq(market.availableUnderDebtCeiling(), type(uint256).max);

        vm.prank(alice);
        market.supply(10000e6);
        vm.prank(alice);
        market.supplyCollateral(20000e18);

        uint256 avail = market.getAvailableToBorrow(alice);
        // Should be limited by other factors, not ceiling
        assertGt(avail, 1000e6);
    }
}
