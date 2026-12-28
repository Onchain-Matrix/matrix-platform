// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/MatrixLiquidationKeeper.sol";
import "../src/MatrixMarket.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixLiquidationKeeperTest is Test {
    MatrixLiquidationKeeper keeper;
    MatrixMarket market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    address owner = address(this);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);
        market = new MatrixMarket(address(loan), address(collateral), address(oracle), address(irm), 0.86e18, owner);
        keeper = new MatrixLiquidationKeeper(address(market), owner);

        loan.mint(alice, 1000e18);
        loan.mint(bob, 1000e18);
        collateral.mint(alice, 1000e18);
        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
        vm.startPrank(bob);
        loan.approve(address(market), type(uint256).max);
        vm.stopPrank();

        // Fund keeper with loan tokens for liquidation
        loan.mint(address(keeper), 1000e18);
        vm.prank(address(keeper));
        loan.approve(address(market), type(uint256).max);
    }

    function testAddAndRemoveBorrower() public {
        keeper.addBorrower(alice);
        assertEq(keeper.getMonitoredCount(), 1);
        assertEq(keeper.monitoredBorrowers(0), alice);

        keeper.removeBorrower(0);
        assertEq(keeper.getMonitoredCount(), 0);
    }

    function testCheckUpkeepHealthy() public {
        keeper.addBorrower(alice);
        (bool needed, ) = keeper.checkUpkeep("");
        assertFalse(needed);
    }

    function testCheckUpkeepUnhealthy() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18);

        oracle.setPrice(0.5e18);
        keeper.addBorrower(alice);

        (bool needed, bytes memory data) = keeper.checkUpkeep("");
        assertTrue(needed);
        (address borrower, uint256 toRepay) = abi.decode(data, (address, uint256));
        assertEq(borrower, alice);
        assertGt(toRepay, 0);
    }

    function testPerformUpkeep() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(100e18);
        vm.prank(alice);
        market.borrow(80e18);

        oracle.setPrice(0.5e18);
        keeper.addBorrower(alice);

        (bool needed, bytes memory data) = keeper.checkUpkeep("");
        assertTrue(needed);

        uint256 debtBefore = market.userBorrowAssets(alice);
        keeper.performUpkeep(data);
        uint256 debtAfter = market.userBorrowAssets(alice);
        assertLt(debtAfter, debtBefore);
    }
}
