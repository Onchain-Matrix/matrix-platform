// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketRiskExtraTest is Test {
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
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.86e18, owner);

        loan.mint(alice, 1000e18);
        collateral.mint(alice, 1000e18);
        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testGetRatesAtUtilization() public {
        (uint256 b0, uint256 s0) = market.getRatesAtUtilization(0);
        (uint256 b95, uint256 s95) = market.getRatesAtUtilization(0.95e18);
        assertGt(b95, b0);
        assertGt(s95, 0);
    }

    function testDistanceToLiquidationHealthy() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(50e18);

        uint256 dist = market.getDistanceToLiquidation(alice);
        assertGt(dist, 0.3e18);
        assertLt(dist, 1e18);
    }

    function testDistanceToLiquidationAtRisk() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18);

        oracle.setPrice(0.9e18);
        uint256 dist = market.getDistanceToLiquidation(alice);
        assertLt(dist, 0.15e18);
    }

    function testDebtCeiling() public {
        assertEq(market.availableUnderDebtCeiling(), type(uint256).max);
        market.setDebtCeiling(200e18);
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(300e18);
        vm.prank(alice);
        market.borrow(50e18);
        assertEq(market.availableUnderDebtCeiling(), 150e18);
    }
}
