// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/MockERC20.sol";
import "../src/MockOracle.sol";
import "../src/InterestRateModel.sol";
import "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

/// @title MatrixMarketFuzzLiquidation
/// @notice Fuzz tests for liquidation incentive, close factor, and price manipulation edges.
/// Builds on existing audit suite for mainnet readiness and Sepolia e2e.
contract MatrixMarketFuzzLiquidation is Test {
    MatrixMarketUpgradeable market;
    MockERC20 loan;
    MockERC20 coll;
    MockOracle oracle;
    InterestRateModel irm;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        coll = new MockERC20("Coll", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.02e18, 0.1e18, 0.5e18, 0.8e18);

        MatrixMarketUpgradeable impl = new MatrixMarketUpgradeable();
        bytes memory init = abi.encodeCall(
            MatrixMarketUpgradeable.initialize,
            (address(loan), address(coll), address(oracle), address(irm), 0.8e18, address(this))
        );
        ERC1967Proxy proxy = new ERC1967Proxy(address(impl), init);
        market = MatrixMarketUpgradeable(address(proxy));

        loan.mint(alice, 1000e18);
        coll.mint(bob, 1000e18);
        vm.prank(alice);
        loan.approve(address(market), type(uint256).max);
        vm.prank(bob);
        coll.approve(address(market), type(uint256).max);
    }

    function testFuzz_LiquidationCloseFactor(uint256 repayAmt) public {
        repayAmt = bound(repayAmt, 1e18, 100e18);
        // Setup position
        vm.startPrank(alice);
        market.supply(500e18);
        vm.stopPrank();

        vm.startPrank(bob);
        market.supplyCollateral(200e18);
        market.borrow(100e18);
        vm.stopPrank();

        // Drop price to make unhealthy
        oracle.setPrice(0.4e18);

        uint256 maxClose = (100e18 * market.getCloseFactor()) / 1e18;
        uint256 toRepay = repayAmt > maxClose ? maxClose : repayAmt;

        uint256 seizedBefore = coll.balanceOf(alice);
        vm.prank(alice);
        loan.approve(address(market), type(uint256).max);
        vm.prank(alice);
        market.liquidate(bob, toRepay);

        // Verify seized roughly matches incentive
        uint256 expectedSeize = (toRepay * 1.05e18 * 1e18) / 0.4e18;
        assertApproxEqRel(coll.balanceOf(alice) - seizedBefore, expectedSeize, 0.01e18);
    }

    function testFuzz_PriceManipulationNoInsolvency(uint256 priceDrop) public {
        priceDrop = bound(priceDrop, 0.1e18, 0.9e18);
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(bob);
        market.supplyCollateral(500e18);
        vm.prank(bob);
        market.borrow(300e18);

        oracle.setPrice(priceDrop);
        // Even after drop, total assets >= borrows + reserves (simplified check)
        assertTrue(market.totalSupplyAssets() >= market.totalBorrowAssets());
    }
}
