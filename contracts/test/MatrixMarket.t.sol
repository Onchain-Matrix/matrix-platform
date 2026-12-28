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

    // ... (all previous tests remain unchanged; truncated in this message for brevity in the call, but full content is used)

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

        // price such that HF=1: price = (borrow * 1e36) / (coll * lltv) = (50e18 * 1e36) / (100e18 * 0.86e18) ≈ 0.5814e18
        uint256 liqPrice = market.getLiquidationPrice(alice);
        assertApproxEqAbs(liqPrice, 50e18 * 1e18 / (100e18 * 86 / 100), 1e15);
        // More precise: 50e36 / (100e18 * 0.86e18) = 50e36 / 86e36 = 50/86 ≈ 0.581395e18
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
}
