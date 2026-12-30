// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketAuditViewsTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 6);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, address(this));

        loan.mint(alice, 1_000_000e6);
        collateral.mint(alice, 1_000_000e18);

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testAvailableToBorrowRespectsAllConstraints() public {
        vm.prank(alice);
        market.supply(1000e6);
        vm.prank(alice);
        market.supplyCollateral(2000e18);

        uint256 byHF = market.maxBorrow(alice);
        uint256 byLiq = market.availableLiquidity();
        uint256 avail = market.getAvailableToBorrow(alice);

        assertLe(avail, byHF);
        assertLe(avail, byLiq);
        assertLe(avail, (1000e6 * 0.95e18) / 1e18);

        // Set debt ceiling binding
        market.setDebtCeiling(200e6);
        avail = market.getAvailableToBorrow(alice);
        assertLe(avail, 200e6);
    }

    function testDistanceToLiquidationZeroWhenUnhealthy() public {
        vm.prank(alice);
        market.supply(1000e6);
        vm.prank(alice);
        market.supplyCollateral(1000e18);
        vm.prank(alice);
        market.borrow(700e6); // HF ~1.14

        uint256 dist = market.getDistanceToLiquidation(alice);
        assertGt(dist, 0);

        // Drop price to make unhealthy
        oracle.setPrice(0.5e18);
        assertEq(market.getDistanceToLiquidation(alice), 0);
        assertLt(market.healthFactor(alice), 1e18);
    }

    function testRatesConsistentWithIRM() public {
        vm.prank(alice);
        market.supply(1000e6);
        vm.prank(alice);
        market.borrow(500e6);

        (uint256 br, uint256 sr) = market.getRates();
        uint256 util = market.getUtilization();
        assertEq(br, irm.borrowRate(util));
        uint256 expectedSR = (br * util * (1e18 - market.reserveFactor())) / (1e18 * 1e18);
        assertEq(sr, expectedSR);
    }

    function testFuzzAvailableNeverExceedsMaxBorrow(uint256 collAmt, uint256 supplyAmt) public {
        collAmt = bound(collAmt, 1e18, 10000e18);
        supplyAmt = bound(supplyAmt, 100e6, 10000e6);

        vm.prank(alice);
        market.supply(supplyAmt);
        vm.prank(alice);
        market.supplyCollateral(collAmt);

        uint256 avail = market.getAvailableToBorrow(alice);
        uint256 maxB = market.maxBorrow(alice);
        assertLe(avail, maxB);
    }
}
