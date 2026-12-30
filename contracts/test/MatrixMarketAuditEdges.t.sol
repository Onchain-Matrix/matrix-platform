// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";
import "../src/FlashLoanReceiver.sol";

contract MatrixMarketAuditEdgesTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;
    FlashLoanReceiver receiver;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, address(this));

        loan.mint(alice, 10_000_000e18);
        collateral.mint(alice, 10_000_000e18);
        loan.mint(bob, 10_000_000e18);
        collateral.mint(bob, 10_000_000e18);

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
        vm.startPrank(bob);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();

        receiver = new FlashLoanReceiver(address(market));
        loan.mint(address(receiver), 1_000_000e18);
        vm.prank(address(receiver));
        loan.approve(address(market), type(uint256).max);
    }

    function testUtilizationCapExact() public {
        vm.prank(alice);
        market.supply(1000e18);
        // Util cap is 95%; max borrow should be ~950e18
        uint256 maxByUtil = (1000e18 * 0.95e18) / 1e18;
        vm.prank(alice);
        market.supplyCollateral(2000e18);
        vm.prank(alice);
        market.borrow(maxByUtil);
        assertApproxEqAbs(market.getUtilization(), 0.95e18, 1);
        // One wei over should revert
        vm.prank(alice);
        vm.expectRevert("utilization cap");
        market.borrow(1);
    }

    function testDebtCeilingWithEMode() public {
        market.setEMode(0.90e18);
        market.setDebtCeiling(500e18);
        vm.prank(alice);
        market.supply(2000e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);
        // Capacity under e-mode would be higher, but ceiling binds
        vm.prank(alice);
        market.borrow(500e18);
        vm.prank(alice);
        vm.expectRevert("debt ceiling");
        market.borrow(1);
        assertEq(market.totalBorrowAssets(), 500e18);
    }

    function testFlashPremiumAccrualToReserves() public {
        vm.prank(alice);
        market.supply(1000e18);
        uint256 reservesBefore = market.protocolReserves();
        uint256 amount = 100e18;
        uint256 premium = market.getFlashLoanPremium(amount);
        receiver.executeFlash(amount, "");
        assertEq(market.protocolReserves(), reservesBefore + premium);
        // Liquidity restored + premium
        assertEq(loan.balanceOf(address(market)), 1000e18 + premium);
    }

    function testShareRoundingFairness() public {
        // Small deposits to exercise rounding
        vm.prank(alice);
        market.supply(1e6); // 1e6 units
        vm.prank(bob);
        market.supply(1e6);
        // Advance time and accrue so indices move
        vm.warp(block.timestamp + 365 days);
        market.accrueInterest();
        uint256 aliceAssets = market.userSupplyAssets(alice);
        uint256 bobAssets = market.userSupplyAssets(bob);
        // Should be nearly equal (within rounding)
        assertApproxEqAbs(aliceAssets, bobAssets, 10);
    }

    function testMultiUserRFFairness() public {
        market.setReserveFactor(0.2e18); // 20%
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(bob);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(2000e18);
        vm.prank(alice);
        market.borrow(500e18);
        // Accrue significant interest
        vm.warp(block.timestamp + 180 days);
        market.accrueInterest();
        uint256 reserves = market.protocolReserves();
        assertGt(reserves, 0);
        // Both suppliers should have grown proportionally (RF taken out of supply side)
        uint256 aliceSupply = market.userSupplyAssets(alice);
        uint256 bobSupply = market.userSupplyAssets(bob);
        assertApproxEqRel(aliceSupply, bobSupply, 0.01e18); // within 1%
        // Total supply assets > original (interest shared)
        assertGt(market.totalSupplyAssets(), 2000e18);
    }

    function testEModeLiquidationHigherCapacity() public {
        market.setEMode(0.92e18);
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);
        uint256 maxB = market.maxBorrow(alice);
        assertGt(maxB, 800e18); // higher than base 80%
        vm.prank(alice);
        market.borrow(maxB);
        // Price drop to liquidate
        oracle.setPrice(0.85e18);
        assertLt(market.healthFactor(alice), 1e18);
        // Full close possible if severe
        uint256 close = market.getCloseFactor(alice);
        assertTrue(close == 0.5e18 || close == 1e18);
    }
}
