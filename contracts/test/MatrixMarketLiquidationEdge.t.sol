// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockOracle} from "../src/MockOracle.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";

contract MatrixMarketLiquidationEdgeTest is Test {
    MatrixMarketUpgradeable market;
    MockERC20 loan;
    MockERC20 coll;
    MockOracle oracle;
    InterestRateModel irm;
    address owner = address(0x1);
    address borrower = address(0x2);
    address liquidator = address(0x3);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN");
        coll = new MockERC20("Coll", "COLL");
        oracle = new MockOracle();
        oracle.setPrice(1e18);
        irm = new InterestRateModel();
        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(coll), address(oracle), address(irm), 0.8e18, owner);

        loan.mint(borrower, 10000e18);
        loan.mint(liquidator, 10000e18);
        coll.mint(borrower, 10000e18);
        vm.startPrank(borrower);
        loan.approve(address(market), type(uint256).max);
        coll.approve(address(market), type(uint256).max);
        vm.stopPrank();
        vm.startPrank(liquidator);
        loan.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testLiquidationNormalCloseFactor() public {
        vm.startPrank(borrower);
        market.supply(2000e18);
        market.supplyCollateral(1000e18);
        market.borrow(700e18); // under 80%
        vm.stopPrank();

        // Mild price drop to HF ~0.97 (above 0.95)
        oracle.setPrice(0.85e18);
        uint256 hf = market.healthFactor(borrower);
        assertLt(hf, 1e18);
        assertGt(hf, 0.95e18);
        assertEq(market.getCloseFactor(borrower), 0.5e18);

        uint256 debtBefore = market.userBorrowAssets(borrower);
        uint256 maxRepay = (debtBefore * 0.5e18) / 1e18;

        vm.startPrank(liquidator);
        market.liquidate(borrower, maxRepay);
        vm.stopPrank();

        // Debt reduced by ~50%
        assertApproxEqAbs(market.userBorrowAssets(borrower), debtBefore - maxRepay, 1e15);
        // Collateral seized with incentive
        assertLt(market.collateralBalance(borrower), 1000e18);
    }

    function testLiquidationSevereCloseFactor() public {
        vm.startPrank(borrower);
        market.supply(2000e18);
        market.supplyCollateral(1000e18);
        market.borrow(700e18);
        vm.stopPrank();

        // Severe drop to HF < 0.95
        oracle.setPrice(0.6e18);
        assertLt(market.healthFactor(borrower), 0.95e18);
        assertEq(market.getCloseFactor(borrower), 1e18);

        uint256 debtBefore = market.userBorrowAssets(borrower);

        vm.startPrank(liquidator);
        market.liquidate(borrower, debtBefore); // full close
        vm.stopPrank();

        assertEq(market.userBorrowAssets(borrower), 0);
        assertLt(market.collateralBalance(borrower), 1000e18);
    }

    function testSeizeAccuracyWithIncentive() public {
        vm.startPrank(borrower);
        market.supply(1000e18);
        market.supplyCollateral(1000e18);
        market.borrow(500e18);
        vm.stopPrank();

        oracle.setPrice(0.7e18);
        assertLt(market.healthFactor(borrower), 1e18);

        uint256 repay = 100e18;
        uint256 expectedSeize = market.estimateSeize(borrower, repay);

        uint256 collBefore = market.collateralBalance(borrower);

        vm.startPrank(liquidator);
        market.liquidate(borrower, repay);
        vm.stopPrank();

        assertEq(market.collateralBalance(borrower), collBefore - expectedSeize);
    }

    function testCannotLiquidateHealthy() public {
        vm.startPrank(borrower);
        market.supply(1000e18);
        market.supplyCollateral(1000e18);
        market.borrow(400e18);
        vm.stopPrank();

        assertGe(market.healthFactor(borrower), 1e18);

        vm.startPrank(liquidator);
        vm.expectRevert("healthy");
        market.liquidate(borrower, 100e18);
        vm.stopPrank();
    }

    function testEModeAffectsSeizeAndClose() public {
        vm.startPrank(borrower);
        market.supply(1000e18);
        market.supplyCollateral(1000e18);
        market.borrow(700e18);
        vm.stopPrank();

        oracle.setPrice(0.75e18);
        assertLt(market.healthFactor(borrower), 1e18);

        // Enable e-mode
        vm.prank(owner);
        market.setEMode(0.9e18);
        assertGt(market.healthFactor(borrower), 1e18); // now healthy

        vm.startPrank(liquidator);
        vm.expectRevert("healthy");
        market.liquidate(borrower, 100e18);
        vm.stopPrank();

        // Disable and re-test
        vm.prank(owner);
        market.setEMode(0);
        assertLt(market.healthFactor(borrower), 1e18);
    }
}
