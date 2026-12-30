// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";
import "../src/FlashLoanReceiver.sol";

contract MatrixMarketAuditEModeFlashTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;
    FlashLoanReceiver receiver;

    address alice = address(0xA11CE);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 6);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.05e18 / 365 days, 0.5e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, address(this));

        receiver = new FlashLoanReceiver();

        loan.mint(alice, 10_000_000e6);
        loan.mint(address(receiver), 1_000_000e6);
        collateral.mint(alice, 10_000_000e18);

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();

        vm.prank(address(receiver));
        loan.approve(address(market), type(uint256).max);
    }

    function testFlashUnderEModePremiumToReserves() public {
        market.setEMode(0.90e18);
        market.setReserveFactor(0.15e18);

        vm.prank(alice);
        market.supply(5000e6);
        vm.prank(alice);
        market.supplyCollateral(10000e18);
        vm.prank(alice);
        market.borrow(3000e6);

        uint256 reservesBefore = market.protocolReserves();
        uint256 amount = 1000e6;
        uint256 premium = market.getFlashLoanPremium(amount);

        market.flashLoan(address(receiver), amount, "");

        assertEq(market.protocolReserves(), reservesBefore + premium);
        // e-mode does not affect flash premium routing
        assertEq(market.eModeLLTV(), 0.90e18);
    }

    function testLiquidationAfterFlashIsolated() public {
        market.setEMode(0.85e18);

        vm.prank(alice);
        market.supply(8000e6);
        vm.prank(alice);
        market.supplyCollateral(5000e18);
        vm.prank(alice);
        market.borrow(3500e6);

        // Flash does not change user position
        uint256 debtBefore = market.userBorrowAssets(alice);
        market.flashLoan(address(receiver), 500e6, "");
        assertEq(market.userBorrowAssets(alice), debtBefore);

        // Drop price to make liquidatable
        oracle.setPrice(0.7e18);
        assertLt(market.healthFactor(alice), 1e18);

        uint256 maxRepay = (market.userBorrowAssets(alice) * market.getCloseFactor(alice)) / 1e18;
        vm.prank(address(0xB0B));
        // Bob liquidates
        loan.mint(address(0xB0B), maxRepay);
        vm.prank(address(0xB0B));
        loan.approve(address(market), maxRepay);
        vm.prank(address(0xB0B));
        market.liquidate(alice, maxRepay / 2);

        assertLt(market.collateralBalance(alice), 5000e18);
        assertLt(market.userBorrowAssets(alice), debtBefore);
    }

    function testEModeHigherCapacityWithFlashLiquidity() public {
        market.setEMode(0.92e18);

        vm.prank(alice);
        market.supply(10000e6);
        vm.prank(alice);
        market.supplyCollateral(10000e18);

        uint256 maxBorrow = market.maxBorrow(alice);
        assertGt(maxBorrow, 8000e6); // higher than base 80%

        vm.prank(alice);
        market.borrow(7000e6);

        // Flash still limited by available liquidity
        uint256 avail = market.availableLiquidity();
        assertGt(avail, 0);
        market.flashLoan(address(receiver), avail / 2, "");
        assertGt(market.protocolReserves(), 0);
    }

    function testFlashDoesNotBypassDebtCeiling() public {
        market.setDebtCeiling(2000e6);
        market.setEMode(0.90e18);

        vm.prank(alice);
        market.supply(5000e6);
        vm.prank(alice);
        market.supplyCollateral(10000e18);
        vm.prank(alice);
        market.borrow(1800e6);

        // Flash is temporary; does not increase permanent debt
        market.flashLoan(address(receiver), 500e6, "");
        assertLe(market.totalBorrowAssets(), 2000e6);
        assertLe(market.getAvailableToBorrow(alice), 200e6);
    }
}
