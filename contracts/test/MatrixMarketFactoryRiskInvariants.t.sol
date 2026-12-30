// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MatrixFactory} from "../src/MatrixFactory.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockOracle} from "../src/MockOracle.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";

contract MatrixMarketFactoryRiskInvariantsTest is Test {
    MatrixFactory factory;
    MatrixMarketUpgradeable impl;
    MockERC20 loan;
    MockERC20 coll1;
    MockERC20 coll2;
    MockOracle oracle;
    InterestRateModel irm;

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        coll1 = new MockERC20("Coll1", "C1", 18);
        coll2 = new MockERC20("Coll2", "C2", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel();
        impl = new MatrixMarketUpgradeable();

        factory = new MatrixFactory(address(impl), address(this));
    }

    function testAggregateConsistencyAfterDeploy() public {
        address m1 = factory.deployMarketFull(
            address(loan), address(coll1), address(oracle), address(irm),
            0.75e18, 0.1e18, 0, 0, 100e18, 0.85e18
        );
        address m2 = factory.deployMarketFull(
            address(loan), address(coll2), address(oracle), address(irm),
            0.70e18, 0.1e18, 0, 0, 50e18, 0
        );

        factory.setMarketIsolationMode(m2, true);

        uint256 count = factory.getIsolationMarketCount();
        assertEq(count, 1);

        (address[] memory markets, bool[] memory isolations, , ) = factory.getAllMarketsRiskOverview();
        assertEq(markets.length, 2);
        assertFalse(isolations[0]);
        assertTrue(isolations[1]);

        uint256 aggRes = factory.getAggregateReserves();
        assertEq(aggRes, 0); // no interest yet

        uint256 aggLiq = factory.getAggregateAvailableLiquidity();
        assertEq(aggLiq, 0);
    }

    function testIsolationCountIncrementsCorrectly() public {
        address m = factory.deployMarket(
            address(loan), address(coll1), address(oracle), address(irm), 0.8e18
        );
        assertEq(factory.getIsolationMarketCount(), 0);

        factory.setMarketIsolationMode(m, true);
        assertEq(factory.getIsolationMarketCount(), 1);

        factory.setMarketIsolationMode(m, false);
        assertEq(factory.getIsolationMarketCount(), 0);
    }
}
