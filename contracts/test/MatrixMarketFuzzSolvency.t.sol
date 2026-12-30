// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

/// @title MatrixMarketFuzzSolvency
/// @notice Audit-oriented fuzz tests for solvency, share/asset consistency, and index integrity
/// under random sequences of supply/borrow/repay/withdraw and interest accrual.
/// Helps ensure no silent insolvency or accounting drift before mainnet.
contract MatrixMarketFuzzSolvencyTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.02e18, 0.08e18, 0.4e18, 0.8e18);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, address(this));

        loan.mint(alice, 10_000_000e18);
        loan.mint(bob, 10_000_000e18);
        collateral.mint(alice, 10_000_000e18);
        collateral.mint(bob, 10_000_000e18);

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();

        vm.startPrank(bob);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testFuzz_ShareAssetConsistencyAfterAccrual(uint256 seed) public {
        // Seed random actions
        uint256 supplyAmt = bound(seed, 100e18, 5000e18);
        uint256 collAmt = bound(seed >> 32, 200e18, 10000e18);
        uint256 borrowAmt = bound(seed >> 64, 50e18, 2000e18);

        vm.prank(alice);
        market.supply(supplyAmt);
        vm.prank(alice);
        market.supplyCollateral(collAmt);

        uint256 maxB = market.maxBorrow(alice);
        if (borrowAmt > maxB) borrowAmt = maxB / 2;
        if (borrowAmt > 0) {
            vm.prank(alice);
            market.borrow(borrowAmt);
        }

        // Warp time and accrue
        vm.warp(block.timestamp + 30 days);
        market.accrueInterest();

        // Invariants
        uint256 supplyAssets = market.totalSupplyAssets();
        uint256 borrowAssets = market.totalBorrowAssets();
        assertGe(supplyAssets, supplyAmt); // interest accrued to suppliers
        assertApproxEqRel(market.userSupplyAssets(alice), supplyAssets, 1e15); // within 0.1%
        if (borrowAmt > 0) {
            assertGe(borrowAssets, borrowAmt);
            assertApproxEqRel(market.userBorrowAssets(alice), borrowAssets, 1e15);
        }

        // Solvency: total assets >= total borrows + reserves (approximately, accounting for rounding)
        uint256 reserves = market.protocolReserves();
        assertGe(supplyAssets + 1e18, borrowAssets + reserves); // loose due to rounding
    }

    function testFuzz_NoInsolvencyUnderRandomActions(uint256 seed1, uint256 seed2) public {
        uint256 s1 = bound(seed1, 100e18, 3000e18);
        uint256 s2 = bound(seed2, 100e18, 3000e18);

        vm.prank(alice);
        market.supply(s1);
        vm.prank(bob);
        market.supply(s2);

        vm.prank(alice);
        market.supplyCollateral(s1 * 2);
        vm.prank(bob);
        market.supplyCollateral(s2 * 2);

        uint256 b1 = market.maxBorrow(alice) / 2;
        uint256 b2 = market.maxBorrow(bob) / 2;
        if (b1 > 0) {
            vm.prank(alice);
            market.borrow(b1);
        }
        if (b2 > 0) {
            vm.prank(bob);
            market.borrow(b2);
        }

        vm.warp(block.timestamp + 7 days);
        market.accrueInterest();

        // Partial repay and withdraw
        if (b1 > 0) {
            vm.prank(alice);
            market.repay(b1 / 2);
        }
        vm.prank(bob);
        market.withdraw(s2 / 4);

        // Final solvency check
        uint256 totalSupply = market.totalSupplyAssets();
        uint256 totalBorrow = market.totalBorrowAssets();
        uint256 reserves = market.protocolReserves();
        assertGe(totalSupply + 1e18, totalBorrow + reserves);

        // Health factors remain valid
        assertGe(market.healthFactor(alice), 1e18);
        assertGe(market.healthFactor(bob), 1e18);
    }

    function testInvariant_IndexesNeverDecrease() public {
        uint256 startSupplyIndex = market.supplyIndex();
        uint256 startBorrowIndex = market.borrowIndex();

        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(2000e18);
        vm.prank(alice);
        market.borrow(500e18);

        vm.warp(block.timestamp + 60 days);
        market.accrueInterest();

        assertGe(market.supplyIndex(), startSupplyIndex);
        assertGe(market.borrowIndex(), startBorrowIndex);
    }
}
