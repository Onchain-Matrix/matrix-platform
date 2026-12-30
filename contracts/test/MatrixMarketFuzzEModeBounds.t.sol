// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketFuzzEModeBoundsTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address owner = address(this);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.75e18, owner);
    }

    function testFuzzEModeMustBeHigherThanBase(uint256 eModeLLTV) public {
        eModeLLTV = bound(eModeLLTV, 0, 1e18);
        if (eModeLLTV == 0 || (eModeLLTV > 0.75e18 && eModeLLTV <= 0.95e18)) {
            market.setEMode(eModeLLTV);
            if (eModeLLTV == 0) {
                assertFalse(market.eModeEnabled());
                assertEq(market.getEffectiveLLTV(), 0.75e18);
            } else {
                assertTrue(market.eModeEnabled());
                assertEq(market.getEffectiveLLTV(), eModeLLTV);
            }
        } else {
            vm.expectRevert("bad e-mode");
            market.setEMode(eModeLLTV);
        }
    }

    function testFuzzEModeMaxBorrowScales(uint256 collAmount, uint256 eModeLLTV) public {
        collAmount = bound(collAmount, 1e18, 10000e18);
        eModeLLTV = bound(eModeLLTV, 0.76e18, 0.95e18);

        market.setEMode(eModeLLTV);

        // Need to supply collateral via a user
        address user = address(0xB0B);
        loan.mint(user, 100000e18);
        collateral.mint(user, collAmount);
        vm.startPrank(user);
        collateral.approve(address(market), type(uint256).max);
        market.supplyCollateral(collAmount);
        vm.stopPrank();

        uint256 expected = (collAmount * eModeLLTV) / 1e18;
        uint256 actual = market.maxBorrow(user);
        assertApproxEqAbs(actual, expected, 1e15); // small rounding tolerance
    }
}
