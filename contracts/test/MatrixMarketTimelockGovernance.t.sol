// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/MatrixTimelock.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract MatrixMarketTimelockGovernanceTest is Test {
    MatrixMarketUpgradeable market;
    MatrixTimelock timelock;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);
    address owner = address(this);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, owner);

        timelock = new MatrixTimelock(owner);
        // Transfer market ownership to timelock for governance flow
        market.transferOwnership(address(timelock));

        loan.mint(alice, 10000e18);
        collateral.mint(alice, 10000e18);
        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testQueueAndExecuteIsolationMode() public {
        bytes32 id = timelock.queueSetIsolationMode(address(market), true);
        // Fast-forward past delay
        vm.warp(block.timestamp + timelock.delay() + 1);
        timelock.execute(id);
        assertTrue(market.isolationMode());
    }

    function testQueueAndExecuteEModeCategory() public {
        bytes32 id = timelock.queueSetEModeCategory(address(market), 1, 0.92e18, "ETH-correlated");
        vm.warp(block.timestamp + timelock.delay() + 1);
        timelock.execute(id);
        (uint256 lltv, string memory label, bool active) = market.eModeCategories(1);
        assertEq(lltv, 0.92e18);
        assertTrue(active);
        assertEq(label, "ETH-correlated");
    }

    function testCannotExecuteBeforeEta() public {
        bytes32 id = timelock.queueSetIsolationMode(address(market), true);
        vm.expectRevert("too early");
        timelock.execute(id);
    }

    function testCancelProposal() public {
        bytes32 id = timelock.queueSetIsolationMode(address(market), true);
        timelock.cancel(id);
        vm.warp(block.timestamp + timelock.delay() + 1);
        vm.expectRevert("invalid");
        timelock.execute(id);
        assertFalse(market.isolationMode());
    }
}
