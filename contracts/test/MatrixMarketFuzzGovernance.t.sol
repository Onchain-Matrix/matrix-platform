// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketFuzzGovernanceTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 coll;

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        coll = new MockERC20("Coll", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.02e18, 0.08e18, 0.4e18, 0.8e18);
        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(coll), address(oracle), address(irm), 0.75e18, address(this));
    }

    function testFuzz_ReserveFactorBounds(uint256 rf) public {
        rf = bound(rf, 0, 0.5e18);
        market.setReserveFactor(rf);
        assertEq(market.reserveFactor(), rf);
    }

    function testFuzz_EModeOnlyHigherThanBase(uint256 emode) public {
        emode = bound(emode, 0.76e18, 0.95e18);
        market.setEMode(emode);
        assertEq(market.getEffectiveLLTV(), emode);
        assertTrue(market.eModeEnabled());
    }

    function testFuzz_LiquidationIncentiveBounds(uint256 incentive) public {
        incentive = bound(incentive, 1e18, 1.15e18);
        market.setLiquidationIncentive(incentive);
        assertEq(market.liquidationIncentive(), incentive);
    }

    function testFuzz_DebtCeilingEnforced(uint256 ceiling, uint256 borrowAmt) public {
        ceiling = bound(ceiling, 100e18, 10000e18);
        borrowAmt = bound(borrowAmt, 1e18, ceiling + 100e18);
        market.setDebtCeiling(ceiling);

        loan.mint(address(this), 20000e18);
        coll.mint(address(this), 20000e18);
        loan.approve(address(market), type(uint256).max);
        coll.approve(address(market), type(uint256).max);

        market.supply(ceiling * 3);
        market.supplyCollateral(ceiling * 3);

        if (borrowAmt <= ceiling) {
            market.borrow(borrowAmt);
            assertLe(market.totalBorrowAssets(), ceiling);
        } else {
            vm.expectRevert("debt ceiling");
            market.borrow(borrowAmt);
        }
    }
}
