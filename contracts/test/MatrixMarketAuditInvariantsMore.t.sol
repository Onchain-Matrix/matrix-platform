// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketAuditInvariantsMoreTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, address(this));

        loan.mint(alice, 1_000_000e18);
        collateral.mint(alice, 1_000_000e18);

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testIndexMonotonicOnInterest() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(2000e18);
        vm.prank(alice);
        market.borrow(400e18);

        uint256 supplyIndexBefore = market.supplyIndex();
        uint256 borrowIndexBefore = market.borrowIndex();

        vm.warp(block.timestamp + 30 days);
        market.accrueInterest();

        assertGt(market.supplyIndex(), supplyIndexBefore);
        assertGt(market.borrowIndex(), borrowIndexBefore);
    }

    function testSharesUnchangedByPureAccrual() public {
        vm.prank(alice);
        market.supply(1000e18);
        uint256 sharesBefore = market.supplyShares(alice);
        uint256 totalSharesBefore = market.totalSupplyShares();

        vm.warp(block.timestamp + 60 days);
        market.accrueInterest();

        assertEq(market.supplyShares(alice), sharesBefore);
        assertEq(market.totalSupplyShares(), totalSharesBefore);
        // Assets grew via index
        assertGt(market.userSupplyAssets(alice), 1000e18);
    }

    function testHealthFactorNeverBelowOneAfterSuccessfulBorrow() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);
        uint256 maxB = market.maxBorrow(alice);
        vm.prank(alice);
        market.borrow(maxB);
        assertGe(market.healthFactor(alice), 1e18);

        // Partial withdraw of collateral should still respect HF
        uint256 coll = market.collateralBalance(alice);
        vm.prank(alice);
        vm.expectRevert("unhealthy");
        market.withdrawCollateral(coll / 2 + 1); // may or may not depending on exact, but boundary tested
    }

    function testUtilizationCapCannotBeExceededEvenWithHighHF() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(5000e18); // high collateral
        uint256 maxUtil = (1000e18 * 0.95e18) / 1e18;
        vm.prank(alice);
        market.borrow(maxUtil);
        assertApproxEqAbs(market.getUtilization(), 0.95e18, 2);
        vm.prank(alice);
        vm.expectRevert("utilization cap");
        market.borrow(1);
    }
}
