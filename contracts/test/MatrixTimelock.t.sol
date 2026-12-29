// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MatrixTimelock} from "../src/MatrixTimelock.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockOracle} from "../src/MockOracle.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

contract MatrixTimelockTest is Test {
    MatrixTimelock timelock;
    MatrixMarketUpgradeable market;
    address owner = address(0x1);
    address user = address(0x2);

    function setUp() public {
        timelock = new MatrixTimelock(owner);
        MockERC20 loan = new MockERC20("L", "L");
        MockERC20 coll = new MockERC20("C", "C");
        MockOracle oracle = new MockOracle();
        oracle.setPrice(1e18);
        InterestRateModel irm = new InterestRateModel();
        MatrixMarketUpgradeable impl = new MatrixMarketUpgradeable();
        bytes memory init = abi.encodeCall(
            MatrixMarketUpgradeable.initialize,
            (address(loan), address(coll), address(oracle), address(irm), 0.8e18, address(timelock))
        );
        ERC1967Proxy proxy = new ERC1967Proxy(address(impl), init);
        market = MatrixMarketUpgradeable(address(proxy));
    }

    function testQueueAndExecuteSetRF() public {
        vm.prank(owner);
        bytes32 id = timelock.queueSetReserveFactor(address(market), 0.2e18);
        vm.warp(block.timestamp + 2 days + 1);
        timelock.execute(id);
        assertEq(market.reserveFactor(), 0.2e18);
    }

    function testQueueSetEMode() public {
        vm.prank(owner);
        bytes32 id = timelock.queueSetEMode(address(market), 0.9e18);
        vm.warp(block.timestamp + 2 days + 1);
        timelock.execute(id);
        assertTrue(market.eModeEnabled());
        assertEq(market.getEffectiveLLTV(), 0.9e18);
    }

    function testTooEarlyReverts() public {
        vm.prank(owner);
        bytes32 id = timelock.queueSetPaused(address(market), true);
        vm.expectRevert("too early");
        timelock.execute(id);
    }
}
