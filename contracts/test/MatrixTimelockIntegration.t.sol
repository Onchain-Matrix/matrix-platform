// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixTimelock.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/MockERC20.sol";
import "../src/MockOracle.sol";
import "../src/InterestRateModel.sol";

contract MatrixTimelockIntegrationTest is Test {
    MatrixTimelock timelock;
    MatrixMarketUpgradeable market;
    MockERC20 loan;
    MockERC20 coll;
    MockOracle oracle;
    InterestRateModel irm;
    address owner = address(this);
    address user = address(0xBEEF);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        coll = new MockERC20("Coll", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.02e18, 0.08e18, 0.4e18, 0.8e18);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(coll), address(oracle), address(irm), 0.8e18, owner);

        timelock = new MatrixTimelock(owner);
        timelock.setDelay(1 hours);

        // Transfer ownership of market to timelock for delayed admin
        market.transferOwnership(address(timelock));
    }

    function testQueueAndExecuteSetReserveFactor() public {
        uint256 newRf = 0.2e18;
        bytes32 id = timelock.queueSetReserveFactor(address(market), newRf);

        vm.warp(block.timestamp + 1 hours + 1);
        timelock.execute(id);

        assertEq(market.reserveFactor(), newRf);
    }

    function testQueueAndExecuteSetEMode() public {
        uint256 newEMode = 0.92e18;
        bytes32 id = timelock.queueSetEMode(address(market), newEMode);

        vm.warp(block.timestamp + 1 hours + 1);
        timelock.execute(id);

        assertEq(market.eModeLLTV(), newEMode);
        assertTrue(market.eModeEnabled());
    }

    function testCannotExecuteBeforeDelay() public {
        bytes32 id = timelock.queueSetReserveFactor(address(market), 0.15e18);
        vm.expectRevert("too early");
        timelock.execute(id);
    }

    function testCancelProposal() public {
        bytes32 id = timelock.queueSetCaps(address(market), 1000e18, 500e18);
        timelock.cancel(id);
        vm.warp(block.timestamp + 2 hours);
        vm.expectRevert("invalid");
        timelock.execute(id);
    }
}
