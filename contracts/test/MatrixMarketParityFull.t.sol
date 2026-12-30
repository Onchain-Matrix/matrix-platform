// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

/**
 * @title MatrixMarketParityFull
 * @notice Comprehensive parity tests covering e-mode efficiency, reserve factor routing,
 *         multi-constraint available borrow, flash premium, and liquidation close factor.
 */
contract MatrixMarketParityFullTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 coll;

    address user = address(0xBEEF);
    address owner = address(this);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        coll = new MockERC20("Coll", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.05e18 / 365 days, 0.8e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(coll), address(oracle), address(irm), 0.75e18, owner);

        loan.mint(user, 100000e18);
        coll.mint(user, 100000e18);
        vm.startPrank(user);
        loan.approve(address(market), type(uint256).max);
        coll.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testEModeIncreasesBorrowPower() public {
        vm.prank(user);
        market.supplyCollateral(1000e18);
        uint256 maxBase = market.maxBorrow(user);
        market.setEMode(0.9e18);
        uint256 maxEMode = market.maxBorrow(user);
        assertGt(maxEMode, maxBase);
        assertEq(market.getEffectiveLLTV(), 0.9e18);
    }

    function testReserveFactorRoutesInterest() public {
        market.setReserveFactor(0.2e18);
        vm.prank(user);
        market.supply(1000e18);
        vm.prank(user);
        market.supplyCollateral(2000e18);
        vm.prank(user);
        market.borrow(500e18);

        uint256 reservesBefore = market.protocolReserves();
        vm.warp(block.timestamp + 30 days);
        market.accrueInterest();
        assertGt(market.protocolReserves(), reservesBefore);
    }

    function testAvailableToBorrowRespectsAllConstraints() public {
        market.setDebtCeiling(200e18);
        market.setBorrowCap(300e18);
        vm.prank(user);
        market.supply(1000e18);
        vm.prank(user);
        market.supplyCollateral(10000e18);

        uint256 avail = market.getAvailableToBorrow(user);
        assertLe(avail, 200e18); // debt ceiling binds
        assertGt(avail, 0);
    }

    function testFlashLoanPremiumToReserves() public {
        vm.prank(user);
        market.supply(1000e18);
        uint256 amount = 100e18;
        uint256 premium = market.getFlashLoanPremium(amount);
        uint256 reservesBefore = market.protocolReserves();

        FlashSelfReceiver receiver = new FlashSelfReceiver(address(market), address(loan));
        loan.mint(address(receiver), premium * 2);

        market.flashLoan(address(receiver), amount, "");
        assertEq(market.protocolReserves(), reservesBefore + premium);
    }

    function testLiquidationCloseFactor() public {
        vm.prank(user);
        market.supply(1000e18);
        vm.prank(user);
        market.supplyCollateral(1000e18);
        vm.prank(user);
        market.borrow(700e18);

        oracle.setPrice(0.5e18);
        assertLt(market.healthFactor(user), 1e18);

        uint256 borrowed = market.userBorrowAssets(user);
        uint256 maxRepay = (borrowed * market.getCloseFactor()) / 1e18;
        assertApproxEqAbs(maxRepay, borrowed / 2, 1e15);
    }
}

contract FlashSelfReceiver {
    address market;
    address token;
    constructor(address m, address t) {
        market = m;
        token = t;
    }
    function onFlashLoan(address, uint256 amount, uint256 premium, bytes calldata) external returns (bytes32) {
        require(msg.sender == market);
        IERC20(token).approve(market, amount + premium);
        return keccak256("ok");
    }
}
