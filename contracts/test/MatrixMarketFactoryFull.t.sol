// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixFactory.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/MockERC20.sol";
import "../src/MockOracle.sol";
import "../src/InterestRateModel.sol";

contract MatrixMarketFactoryFullTest is Test {
    MatrixFactory factory;
    MatrixMarketUpgradeable impl;
    MockERC20 loan;
    MockERC20 coll;
    MockOracle oracle;
    InterestRateModel irm;
    address owner = address(this);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        coll = new MockERC20("Coll", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.02e18, 0.08e18, 0.4e18, 0.8e18);
        impl = new MatrixMarketUpgradeable();
        factory = new MatrixFactory(address(impl), owner);
    }

    function testDeployMarketFullSetsParamsAndEMode() public {
        uint256 baseLltv = 0.8e18;
        uint256 rf = 0.15e18;
        uint256 supplyCap = 1000e18;
        uint256 borrowCap = 500e18;
        uint256 debtCeiling = 400e18;
        uint256 eMode = 0.92e18;

        address market = factory.deployMarketFull(
            address(loan),
            address(coll),
            address(oracle),
            address(irm),
            baseLltv,
            rf,
            supplyCap,
            borrowCap,
            debtCeiling,
            eMode
        );

        MatrixMarketUpgradeable m = MatrixMarketUpgradeable(market);
        assertEq(m.baseLLTV(), baseLltv);
        assertEq(m.reserveFactor(), rf);
        assertEq(m.supplyCap(), supplyCap);
        assertEq(m.borrowCap(), borrowCap);
        assertEq(m.debtCeiling(), debtCeiling);
        assertEq(m.eModeLLTV(), eMode);
        assertTrue(m.eModeEnabled());
        assertEq(m.getEffectiveLLTV(), eMode);
        assertTrue(factory.isMarket(market));
        assertEq(factory.marketCount(), 1);
        assertEq(factory.getDeployedMarkets()[0], market);
    }

    function testDeployMarketFullZeroEModeKeepsBase() public {
        address market = factory.deployMarketFull(
            address(loan), address(coll), address(oracle), address(irm),
            0.75e18, 0.1e18, 0, 0, 0, 0
        );
        MatrixMarketUpgradeable m = MatrixMarketUpgradeable(market);
        assertEq(m.getEffectiveLLTV(), 0.75e18);
        assertFalse(m.eModeEnabled());
    }

    function testOnlyOwnerCanDeploy() public {
        vm.prank(address(0x123));
        vm.expectRevert("only owner");
        factory.deployMarketFull(address(loan), address(coll), address(oracle), address(irm), 0.8e18, 0, 0, 0, 0, 0);
    }
}
