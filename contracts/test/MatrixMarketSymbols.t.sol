// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/MockERC20.sol";
import "../src/MockOracle.sol";
import "../src/InterestRateModel.sol";

contract MatrixMarketSymbolsTest is Test {
    MatrixMarketUpgradeable market;
    MockERC20 loan;
    MockERC20 coll;
    MockOracle oracle;
    InterestRateModel irm;

    address owner = address(0x1);
    address user = address(0x2);

    function setUp() public {
        loan = new MockERC20("USDC", "USDC", 18);
        coll = new MockERC20("WBTC", "WBTC", 8);
        oracle = new MockOracle(20000e18); // 20k
        irm = new InterestRateModel();
        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(coll), address(oracle), address(irm), 0.8e18, owner);
    }

    function testGetSymbols() public {
        (string memory ls, string memory cs) = market.getSymbols();
        assertEq(ls, "USDC");
        assertEq(cs, "WBTC");
    }

    function testGetMarketDetails() public {
        (
            address l,
            address c,
            string memory ls,
            string memory cs,
            uint256 base,
            uint256 eff,
            bool e,
            uint256 rf
        ) = market.getMarketDetails();
        assertEq(l, address(loan));
        assertEq(c, address(coll));
        assertEq(ls, "USDC");
        assertEq(cs, "WBTC");
        assertEq(base, 0.8e18);
        assertEq(eff, 0.8e18);
        assertFalse(e);
        assertEq(rf, 0.1e18);
    }

    function testEModeAffectsDetails() public {
        vm.prank(owner);
        market.setEMode(0.9e18);
        (, , , , , uint256 eff, bool e, ) = market.getMarketDetails();
        assertTrue(e);
        assertEq(eff, 0.9e18);
    }
}
