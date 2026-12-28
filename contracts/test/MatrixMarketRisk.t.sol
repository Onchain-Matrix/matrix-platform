// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/MatrixMarket.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketRiskTest is Test {
    MatrixMarket market;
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
        market = new MatrixMarket(address(loan), address(collateral), address(oracle), address(irm), 0.86e18, address(this));

        loan.mint(alice, 1000e18);
        collateral.mint(alice, 1000e18);
        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testGetRiskIndicatorsHealthy() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(50e18);

        (
            uint256 hf,
            uint256 ltv,
            uint256 liqPrice,
            uint256 capacity,
            bool lowHF,
            bool highUtil
        ) = market.getRiskIndicators(alice);

        assertGt(hf, 1.2e18);
        assertFalse(lowHF);
        assertLt(ltv, 0.86e18);
        assertGt(liqPrice, 0);
        assertGt(capacity, 0);
        assertFalse(highUtil);
    }

    function testGetRiskIndicatorsLowHF() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18);

        oracle.setPrice(0.9e18);

        (uint256 hf, , , , bool lowHF, ) = market.getRiskIndicators(alice);
        assertLt(hf, 1.2e18);
        assertTrue(lowHF);
    }

    function testGetRiskIndicatorsHighUtil() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(300e18);
        vm.prank(alice);
        market.borrow(85e18); // high util

        (, , , , , bool highUtil) = market.getRiskIndicators(alice);
        assertTrue(highUtil);
    }

    function testGetAnnualizedRates() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(40e18);

        (uint256 bAPY, uint256 sAPY) = market.getAnnualizedRates();
        assertGt(bAPY, 0);
        assertGt(sAPY, 0);
        assertLt(sAPY, bAPY);
        // Should be roughly rate * 365 days
        (uint256 bps, ) = market.getRates();
        assertApproxEqAbs(bAPY, bps * 365 days, 1e15);
    }

    function testZeroPriceRisk() public {
        oracle.setPrice(0);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        (uint256 hf, uint256 ltv, uint256 liq, , , ) = market.getRiskIndicators(alice);
        assertEq(hf, type(uint256).max); // no borrow
        assertEq(ltv, 0);
        assertEq(liq, 0);
    }
}
