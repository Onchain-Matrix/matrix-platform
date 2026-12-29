// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockOracle} from "../src/MockOracle.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

contract MatrixMarketAdminTest is Test {
    MatrixMarketUpgradeable market;
    MockERC20 loan;
    MockERC20 coll;
    MockOracle oracle;
    InterestRateModel irm;
    address owner = address(0x1);
    address user = address(0x2);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN");
        coll = new MockERC20("Coll", "COLL");
        oracle = new MockOracle();
        oracle.setPrice(1e18);
        irm = new InterestRateModel();

        MatrixMarketUpgradeable impl = new MatrixMarketUpgradeable();
        bytes memory init = abi.encodeCall(
            MatrixMarketUpgradeable.initialize,
            (address(loan), address(coll), address(oracle), address(irm), 0.8e18, owner)
        );
        ERC1967Proxy proxy = new ERC1967Proxy(address(impl), init);
        market = MatrixMarketUpgradeable(address(proxy));

        loan.mint(user, 1000e18);
        coll.mint(user, 1000e18);
        vm.startPrank(user);
        loan.approve(address(market), type(uint256).max);
        coll.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testPauseBlocksActions() public {
        vm.prank(user);
        market.supply(100e18);

        vm.prank(owner);
        market.setPaused(true);

        vm.prank(user);
        vm.expectRevert("paused");
        market.supply(10e18);

        vm.prank(user);
        vm.expectRevert("paused");
        market.borrow(10e18);

        vm.prank(owner);
        market.setPaused(false);

        // Now works
        vm.prank(user);
        market.withdraw(10e18);
    }

    function testSetLiquidationIncentive() public {
        vm.prank(owner);
        market.setLiquidationIncentive(1.08e18);
        assertEq(market.liquidationIncentive(), 1.08e18);

        vm.prank(owner);
        vm.expectRevert("bad incentive");
        market.setLiquidationIncentive(1.2e18); // too high

        vm.prank(owner);
        vm.expectRevert("bad incentive");
        market.setLiquidationIncentive(0.95e18); // too low
    }

    function testIncentiveAffectsSeizeEstimate() public {
        vm.prank(user);
        market.supplyCollateral(100e18);
        vm.prank(user);
        market.borrow(50e18);

        uint256 seizeBefore = market.estimateSeize(user, 10e18);

        vm.prank(owner);
        market.setLiquidationIncentive(1.1e18);

        uint256 seizeAfter = market.estimateSeize(user, 10e18);
        assertGt(seizeAfter, seizeBefore);
    }

    function testNonOwnerCannotAdmin() public {
        vm.prank(user);
        vm.expectRevert();
        market.setPaused(true);

        vm.prank(user);
        vm.expectRevert();
        market.setLiquidationIncentive(1.06e18);

        vm.prank(user);
        vm.expectRevert();
        market.setReserveFactor(0.2e18);
    }

    function testReservesWithdrawAfterAccrual() public {
        vm.prank(user);
        market.supply(100e18);
        vm.prank(user);
        market.borrow(50e18);

        // Warp to accrue
        vm.warp(block.timestamp + 365 days);
        market.accrueInterest();

        uint256 reserves = market.protocolReserves();
        assertGt(reserves, 0);

        vm.prank(owner);
        market.withdrawReserves(owner, reserves / 2);
        assertEq(market.protocolReserves(), reserves - reserves / 2);
    }
}
