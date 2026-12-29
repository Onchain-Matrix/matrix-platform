// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/MockERC20.sol";
import "../src/MockOracle.sol";
import "../src/InterestRateModel.sol";

contract MatrixMarketAvailableTest is Test {
    MatrixMarketUpgradeable market;
    MockERC20 loan;
    MockERC20 coll;
    MockOracle oracle;
    InterestRateModel irm;
    address user = address(0xBEEF);
    address owner = address(this);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        coll = new MockERC20("Coll", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.02e18, 0.1e18, 0.5e18, 0.8e18);
        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(coll), address(oracle), address(irm), 0.8e18, owner);
        loan.mint(user, 10000e18);
        coll.mint(user, 10000e18);
        vm.startPrank(user);
        loan.approve(address(market), type(uint256).max);
        coll.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testAvailableToBorrowRespectsHF() public {
        vm.prank(user);
        market.supply(1000e18);
        vm.prank(user);
        market.supplyCollateral(1000e18);
        uint256 avail = market.getAvailableToBorrow(user);
        uint256 maxHF = market.maxBorrow(user);
        assertEq(avail, maxHF);
        assertGt(avail, 0);
    }

    function testAvailableToBorrowRespectsUtilCap() public {
        vm.prank(user);
        market.supply(1000e18);
        vm.prank(user);
        market.supplyCollateral(10000e18); // high coll so HF not limiting
        // Borrow close to 95%
        uint256 toBorrow = 900e18;
        vm.prank(user);
        market.borrow(toBorrow);
        uint256 avail = market.getAvailableToBorrow(user);
        assertLt(avail, 100e18); // remaining under 95%
    }

    function testAvailableToBorrowRespectsCaps() public {
        market.setBorrowCap(500e18);
        vm.prank(user);
        market.supply(1000e18);
        vm.prank(user);
        market.supplyCollateral(1000e18);
        uint256 avail = market.getAvailableToBorrow(user);
        assertLe(avail, 500e18);
    }
}
