// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockOracle} from "../src/MockOracle.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

contract MatrixMarketFuzzIsolationEModeTest is Test {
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
        irm = new InterestRateModel();

        MatrixMarketUpgradeable impl = new MatrixMarketUpgradeable();
        bytes memory init = abi.encodeCall(
            MatrixMarketUpgradeable.initialize,
            (address(loan), address(coll), address(oracle), address(irm), 0.75e18, owner)
        );
        market = MatrixMarketUpgradeable(address(new ERC1967Proxy(address(impl), init)));

        loan.mint(user, 1_000_000e18);
        coll.mint(user, 1_000_000e18);
        vm.startPrank(user);
        loan.approve(address(market), type(uint256).max);
        coll.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testIsolationModeEnforcesCeiling() public {
        market.setIsolationMode(true);
        market.setDebtCeiling(100e18);
        assertTrue(market.isolationMode());

        vm.prank(user);
        market.supply(500e18);
        vm.prank(user);
        market.supplyCollateral(200e18);

        vm.prank(user);
        market.borrow(80e18); // under ceiling

        vm.expectRevert("debt ceiling");
        vm.prank(user);
        market.borrow(30e18); // would exceed
    }

    function testFuzzCategoryEModeHealthTransition(uint256 collAmt, uint256 borrowAmt, uint8 catId) public {
        collAmt = bound(collAmt, 10e18, 500e18);
        borrowAmt = bound(borrowAmt, 1e18, collAmt / 2);
        catId = uint8(bound(catId, 1, 5));

        market.setEModeCategory(catId, 0.90e18, "Correlated");
        market.setEMode(0.85e18); // global

        vm.startPrank(user);
        market.supply(collAmt * 2);
        market.supplyCollateral(collAmt);
        market.borrow(borrowAmt);

        uint256 hfBefore = market.healthFactor(user);
        market.setUserEMode(catId);
        uint256 hfAfter = market.healthFactor(user);
        vm.stopPrank();

        // Higher LLTV should improve or maintain HF
        assertGe(hfAfter, hfBefore);
        assertGe(hfAfter, 1e18);
    }

    function testFuzzIsolationDoesNotBreakHealthyPositions(uint256 ceiling) public {
        ceiling = bound(ceiling, 50e18, 200e18);
        market.setIsolationMode(true);
        market.setDebtCeiling(ceiling);

        vm.startPrank(user);
        market.supply(ceiling * 3);
        market.supplyCollateral(ceiling * 2);
        market.borrow(ceiling / 2);
        vm.stopPrank();

        assertGe(market.healthFactor(user), 1e18);
        assertLe(market.totalBorrowAssets(), ceiling);
    }
}
