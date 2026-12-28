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
}
