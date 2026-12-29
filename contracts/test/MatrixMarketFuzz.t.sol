// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketFuzzTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, address(this));

        loan.mint(alice, 1_000_000e18);
        collateral.mint(alice, 1_000_000e18);
        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testFuzz_SupplyBorrowHealthy(uint256 supplyAmt, uint256 collAmt, uint256 borrowAmt) public {
        supplyAmt = bound(supplyAmt, 1e18, 10_000e18);
        collAmt = bound(collAmt, 1e18, 10_000e18);
        borrowAmt = bound(borrowAmt, 1, (collAmt * 0.7e18) / 1e18); // stay under 70% for safety

        vm.startPrank(alice);
        market.supply(supplyAmt);
        market.supplyCollateral(collAmt);
        if (borrowAmt > 0) {
            market.borrow(borrowAmt);
        }
        vm.stopPrank();

        assertTrue(market.healthFactor(alice) >= 1e18 || borrowAmt == 0);
        assertEq(market.totalSupplyAssets(), supplyAmt);
        assertEq(market.userBorrowAssets(alice), borrowAmt);
    }

    function testFuzz_InterestAccruesPositive(uint256 dt) public {
        dt = bound(dt, 1 hours, 30 days);
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(2000e18);
        vm.prank(alice);
        market.borrow(500e18);

        uint256 reservesBefore = market.protocolReserves();
        uint256 supplyBefore = market.totalSupplyAssets();

        vm.warp(block.timestamp + dt);
        market.accrueInterest();

        assertGt(market.protocolReserves(), reservesBefore);
        assertGt(market.totalSupplyAssets(), supplyBefore);
    }

    function testFuzz_EModeIncreasesMaxBorrow(uint256 eModeLLTV) public {
        eModeLLTV = bound(eModeLLTV, 0.81e18, 0.95e18);
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);

        uint256 maxBase = market.maxBorrow(alice);
        market.setEMode(eModeLLTV);
        uint256 maxE = market.maxBorrow(alice);
        assertGt(maxE, maxBase);
        assertEq(market.getEffectiveLLTV(), eModeLLTV);
    }
}
