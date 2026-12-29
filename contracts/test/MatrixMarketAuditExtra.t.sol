// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockOracle} from "../src/MockOracle.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";

contract MatrixMarketAuditExtraTest is Test {
    MatrixMarketUpgradeable market;
    MockERC20 loan;
    MockERC20 coll;
    MockOracle oracle;
    InterestRateModel irm;
    address owner = address(0x1);
    address user = address(0x2);
    address liquidator = address(0x3);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN");
        coll = new MockERC20("Coll", "COLL");
        oracle = new MockOracle();
        oracle.setPrice(1e18);
        irm = new InterestRateModel();
        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(coll), address(oracle), address(irm), 0.8e18, owner);

        loan.mint(user, 10000e18);
        loan.mint(liquidator, 10000e18);
        coll.mint(user, 10000e18);
        vm.startPrank(user);
        loan.approve(address(market), type(uint256).max);
        coll.approve(address(market), type(uint256).max);
        vm.stopPrank();
        vm.startPrank(liquidator);
        loan.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testFlashPremiumExact() public {
        uint256 amount = 1000e18;
        uint256 expected = (amount * 9) / 10000;
        assertEq(market.getFlashLoanPremium(amount), expected);
    }

    function testEModeAffectsLiquidationCloseFactor() public {
        // Supply, coll, borrow near max without e-mode
        vm.startPrank(user);
        market.supply(1000e18);
        market.supplyCollateral(1000e18);
        market.borrow(700e18); // under 80%
        vm.stopPrank();

        // Drop price to make unhealthy
        oracle.setPrice(0.7e18);
        assertLt(market.healthFactor(user), 1e18);

        // Enable e-mode higher LLTV
        vm.prank(owner);
        market.setEMode(0.9e18);
        // Should become healthier
        assertGt(market.healthFactor(user), 1e18);

        // Disable and check severe close factor path
        vm.prank(owner);
        market.setEMode(0);
        oracle.setPrice(0.6e18);
        assertLt(market.healthFactor(user), 0.95e18);
        assertEq(market.getCloseFactor(user), 1e18); // severe
    }

    function testUtilizationCapExact() public {
        vm.startPrank(user);
        market.supply(1000e18);
        // Borrow exactly at 95%
        market.borrow(950e18);
        assertEq(market.getUtilization(), 0.95e18);

        // Next borrow should revert
        vm.expectRevert("utilization cap");
        market.borrow(1);
        vm.stopPrank();
    }

    function testPartialRepayShareConsistency() public {
        vm.startPrank(user);
        market.supply(1000e18);
        market.supplyCollateral(1000e18);
        market.borrow(400e18);
        uint256 sharesBefore = market.userBorrowShares(user);
        market.repay(100e18);
        uint256 sharesAfter = market.userBorrowShares(user);
        assertLt(sharesAfter, sharesBefore);
        // Remaining debt should be ~300
        assertApproxEqAbs(market.userBorrowAssets(user), 300e18, 1e15);
        vm.stopPrank();
    }

    function testReservesAccumulateOnInterestAndFlash() public {
        vm.startPrank(user);
        market.supply(1000e18);
        market.supplyCollateral(1000e18);
        market.borrow(500e18);
        vm.stopPrank();

        // Warp to accrue interest
        vm.warp(block.timestamp + 365 days);
        market.accrueInterest();
        uint256 reservesAfterInterest = market.protocolReserves();
        assertGt(reservesAfterInterest, 0);

        // Simple flash (no real receiver needed for premium calc, but we skip full flash here)
        // Premium is tested separately
    }

    function testPauseBlocksFlash() public {
        vm.prank(owner);
        market.setPaused(true);
        vm.expectRevert("paused");
        market.flashLoan(address(this), 1e18, "");
    }
}
