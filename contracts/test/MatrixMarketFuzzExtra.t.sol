// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract MatrixMarketFuzzExtraTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, address(this));

        loan.mint(alice, 1_000_000e18);
        collateral.mint(alice, 1_000_000e18);
        loan.mint(bob, 1_000_000e18);
        collateral.mint(bob, 1_000_000e18);

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();

        vm.startPrank(bob);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testFuzz_LiquidationCloseFactor(uint256 collAmt, uint256 borrowAmt) public {
        collAmt = bound(collAmt, 100e18, 5_000e18);
        borrowAmt = bound(borrowAmt, (collAmt * 0.7e18) / 1e18, (collAmt * 0.79e18) / 1e18);

        vm.startPrank(alice);
        market.supply(borrowAmt * 2);
        market.supplyCollateral(collAmt);
        market.borrow(borrowAmt);
        vm.stopPrank();

        // Drop price to make unhealthy
        oracle.setPrice(0.7e18);

        uint256 hf = market.healthFactor(alice);
        uint256 closeFactor = market.getCloseFactor(alice);

        assertTrue(hf < 1e18);
        if (hf < 0.95e18) {
            assertEq(closeFactor, 1e18);
        } else {
            assertEq(closeFactor, 0.5e18);
        }

        uint256 maxRepay = (market.userBorrowAssets(alice) * closeFactor) / 1e18;
        vm.prank(bob);
        market.liquidate(alice, maxRepay);

        assertLe(market.userBorrowAssets(alice), borrowAmt - maxRepay + 1); // allow rounding
    }

    function testFuzz_FlashLoanPremiumAccrues(uint256 amount) public {
        amount = bound(amount, 1e18, 10_000e18);
        vm.prank(alice);
        market.supply(amount * 2);

        uint256 reservesBefore = market.protocolReserves();
        uint256 premium = market.getFlashLoanPremium(amount);

        // Simple receiver that just repays
        address receiver = address(new SimpleFlashReceiver(address(market), address(loan)));
        loan.mint(receiver, premium);

        market.flashLoan(receiver, amount, "");

        assertEq(market.protocolReserves(), reservesBefore + premium);
    }

    function testFuzz_ReserveFactorSplitsInterest(uint256 rf, uint256 dt) public {
        rf = bound(rf, 0, 0.5e18);
        dt = bound(dt, 1 hours, 7 days);

        market.setReserveFactor(rf);

        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(2000e18);
        vm.prank(alice);
        market.borrow(500e18);

        uint256 reservesBefore = market.protocolReserves();
        uint256 supplyBefore = market.totalSupplyAssets();

        vm.warp(block.timestamp + dt);
        market.accrueInterest();

        uint256 interest = market.protocolReserves() - reservesBefore + (market.totalSupplyAssets() - supplyBefore);
        uint256 expectedToReserves = (interest * rf) / 1e18;
        assertApproxEqAbs(market.protocolReserves() - reservesBefore, expectedToReserves, 1);
    }

    function testFuzz_UtilizationCapEnforced(uint256 supplyAmt, uint256 borrowAmt) public {
        supplyAmt = bound(supplyAmt, 100e18, 10_000e18);
        borrowAmt = bound(borrowAmt, 1, supplyAmt);

        vm.prank(alice);
        market.supply(supplyAmt);
        vm.prank(alice);
        market.supplyCollateral(supplyAmt * 2);

        uint256 maxUnderCap = (supplyAmt * 0.95e18) / 1e18;
        if (borrowAmt <= maxUnderCap) {
            vm.prank(alice);
            market.borrow(borrowAmt);
            assertLe(market.getUtilization(), 0.95e18);
        } else {
            vm.prank(alice);
            vm.expectRevert("utilization cap");
            market.borrow(borrowAmt);
        }
    }
}

contract SimpleFlashReceiver {
    address market;
    address loan;
    constructor(address _market, address _loan) {
        market = _market;
        loan = _loan;
    }
    function onFlashLoan(address, address, uint256 amount, uint256 premium, bytes calldata) external returns (bytes32) {
        IERC20(loan).transfer(market, amount + premium);
        return keccak256("ERC3156FlashBorrower.onFlashLoan");
    }
}