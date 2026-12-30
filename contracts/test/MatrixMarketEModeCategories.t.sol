// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketEModeCategoriesTest is Test {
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

        loan.mint(alice, 10000e18);
        collateral.mint(alice, 10000e18);
        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testCategoryEModeHigherPower() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);

        uint256 maxBase = market.maxBorrow(alice);
        assertApproxEqAbs(maxBase, 800e18, 1e18);

        // Owner sets category 1 for correlated (e.g. ETH/LST) at 92%
        market.setEModeCategory(1, 0.92e18, "ETH-correlated");

        // Alice opts in
        vm.prank(alice);
        market.setUserEMode(1);

        assertEq(market.userEModeCategory(alice), 1);
        assertEq(market.getUserEffectiveLLTV(alice), 0.92e18);

        uint256 maxCat = market.maxBorrow(alice);
        assertApproxEqAbs(maxCat, 920e18, 1e18);
        assertGt(maxCat, maxBase);

        vm.prank(alice);
        market.borrow(900e18);
        assertTrue(market.healthFactor(alice) > 1e18);
    }

    function testCategoryExitRequiresHealthy() public {
        market.setEModeCategory(1, 0.92e18, "test");
        vm.prank(alice);
        market.supplyCollateral(1000e18);
        vm.prank(alice);
        market.setUserEMode(1);
        vm.prank(alice);
        market.supply(1000e18); // need supply for borrow liquidity
        vm.prank(alice);
        market.borrow(900e18);

        // Cannot exit to lower LLTV while unhealthy
        vm.prank(alice);
        vm.expectRevert("unhealthy after e-mode");
        market.setUserEMode(0);

        // Repay some, then exit
        vm.prank(alice);
        market.repay(200e18);
        vm.prank(alice);
        market.setUserEMode(0);
        assertEq(market.userEModeCategory(alice), 0);
    }

    function testInvalidCategory() public {
        vm.prank(alice);
        vm.expectRevert("category not active");
        market.setUserEMode(5);
    }
}
