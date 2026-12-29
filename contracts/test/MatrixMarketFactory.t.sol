// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MatrixFactory} from "../src/MatrixFactory.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockOracle} from "../src/MockOracle.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";

contract MatrixMarketFactoryTest is Test {
    MatrixFactory factory;
    MatrixMarketUpgradeable impl;
    MockERC20 loan;
    MockERC20 coll;
    MockOracle oracle;
    InterestRateModel irm;
    address owner = address(0x1);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN");
        coll = new MockERC20("Coll", "COLL");
        oracle = new MockOracle();
        oracle.setPrice(1e18);
        irm = new InterestRateModel();
        impl = new MatrixMarketUpgradeable();
        factory = new MatrixFactory(address(impl), owner);
    }

    function testDeployMarketTracks() public {
        vm.prank(owner);
        address m = factory.deployMarket(address(loan), address(coll), address(oracle), address(irm), 0.8e18);
        assertTrue(factory.isMarket(m));
        assertEq(factory.marketCount(), 1);
        address[] memory list = factory.getDeployedMarkets();
        assertEq(list[0], m);
    }

    function testDeployWithParams() public {
        vm.prank(owner);
        address m = factory.deployMarketWithParams(
            address(loan), address(coll), address(oracle), address(irm),
            0.75e18, 0.15e18, 1000e18, 500e18, 400e18
        );
        MatrixMarketUpgradeable market = MatrixMarketUpgradeable(m);
        assertEq(market.reserveFactor(), 0.15e18);
        assertEq(market.supplyCap(), 1000e18);
        assertEq(market.borrowCap(), 500e18);
        assertEq(market.debtCeiling(), 400e18);
        assertEq(market.baseLLTV(), 0.75e18);
    }

    function testDeployWithEMode() public {
        vm.prank(owner);
        address m = factory.deployMarketWithEMode(
            address(loan), address(coll), address(oracle), address(irm), 0.8e18, 0.92e18
        );
        MatrixMarketUpgradeable market = MatrixMarketUpgradeable(m);
        assertTrue(market.eModeEnabled());
        assertEq(market.getEffectiveLLTV(), 0.92e18);
        (address l, address c, uint256 lltv, bool em, uint256 rf) = factory.getMarketDetails(m);
        assertEq(l, address(loan));
        assertEq(c, address(coll));
        assertEq(lltv, 0.92e18);
        assertTrue(em);
        assertEq(rf, 0.1e18); // default
    }

    function testNonOwnerCannotDeploy() public {
        vm.prank(address(0x2));
        vm.expectRevert("only owner");
        factory.deployMarket(address(loan), address(coll), address(oracle), address(irm), 0.8e18);
    }

    function testOwnershipTransfer() public {
        address newOwner = address(0x99);
        vm.prank(owner);
        factory.transferOwnership(newOwner);
        assertEq(factory.owner(), newOwner);
    }
}
