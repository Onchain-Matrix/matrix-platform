// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketEModeTest is Test {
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

    function testEModeHigherLLTV() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);

        // Without e-mode, max borrow ~800
        uint256 maxNoE = market.maxBorrow(alice);
        assertApproxEqAbs(maxNoE, 800e18, 1e18);

        // Enable e-mode at 90%
        market.setEMode(0.90e18);
        assertTrue(market.eModeEnabled());
        assertEq(market.getEffectiveLLTV(), 0.90e18);

        uint256 maxWithE = market.maxBorrow(alice);
        assertApproxEqAbs(maxWithE, 900e18, 1e18);
        assertGt(maxWithE, maxNoE);

        // Can borrow more
        vm.prank(alice);
        market.borrow(850e18);
        assertTrue(market.healthFactor(alice) > 1e18);
    }

    function testEModeDisable() public {
        market.setEMode(0.90e18);
        market.setEMode(0);
        assertFalse(market.eModeEnabled());
        assertEq(market.getEffectiveLLTV(), 0.80e18);
    }
}
