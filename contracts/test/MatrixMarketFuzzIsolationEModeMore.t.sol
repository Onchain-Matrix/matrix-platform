// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockOracle} from "../src/MockOracle.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

contract MatrixMarketFuzzIsolationEModeMoreTest is Test {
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

    function testFuzzCategorySwitchPreservesHealthWhenNoDebt(uint8 catId) public {
        catId = uint8(bound(catId, 1, 10));
        market.setEModeCategory(catId, 0.92e18, "HighCorr");

        vm.prank(user);
        market.supplyCollateral(100e18);

        vm.prank(user);
        market.setUserEMode(catId);

        assertEq(market.userEModeCategory(user), catId);
        assertEq(market.getUserEffectiveLLTV(user), 0.92e18);
        assertEq(market.healthFactor(user), type(uint256).max);
    }

    function testFuzzIsolationCeilingWithAccrual(uint256 ceiling, uint256 elapsed) public {
        ceiling = bound(ceiling, 100e18, 500e18);
        elapsed = bound(elapsed, 1 hours, 30 days);

        market.setIsolationMode(true);
        market.setDebtCeiling(ceiling);

        vm.startPrank(user);
        market.supply(ceiling * 4);
        market.supplyCollateral(ceiling * 3);
        market.borrow(ceiling / 2);
        vm.stopPrank();

        uint256 borrowBefore = market.totalBorrowAssets();
        vm.warp(block.timestamp + elapsed);
        market.accrueInterest();

        uint256 borrowAfter = market.totalBorrowAssets();
        assertGe(borrowAfter, borrowBefore);
        // Ceiling is checked on borrow, not on accrual growth for existing debt
        assertLe(borrowBefore, ceiling);
    }

    function testFuzzCannotOptIntoInactiveCategory(uint8 catId) public {
        catId = uint8(bound(catId, 1, 5));
        // No setEModeCategory called

        vm.prank(user);
        vm.expectRevert("category not active");
        market.setUserEMode(catId);
    }

    function testFuzzIsolationDoesNotAffectCollateralWithdrawalHealth() public {
        market.setIsolationMode(true);
        market.setDebtCeiling(200e18);

        vm.startPrank(user);
        market.supply(300e18);
        market.supplyCollateral(150e18);
        market.borrow(50e18);

        uint256 hf = market.healthFactor(user);
        assertGe(hf, 1e18);

        // Can still withdraw excess collateral if healthy
        market.withdrawCollateral(10e18);
        assertGe(market.healthFactor(user), 1e18);
        vm.stopPrank();
    }
}
