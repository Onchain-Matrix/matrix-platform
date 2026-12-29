// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

/**
 * @title MatrixMarketAuditMore
 * @notice Additional audit tests: multi-user interest, share rounding, flash premium edges,
 *         liquidation after e-mode, health after partial repay, and available-to-borrow under caps.
 */
contract MatrixMarketAuditMoreTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 coll;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    address liquidator = address(0x11Q);
    address owner = address(this);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        coll = new MockERC20("Coll", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.05e18 / 365 days, 0.8e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(coll), address(oracle), address(irm), 0.8e18, owner);

        loan.mint(alice, 10000e18);
        loan.mint(bob, 10000e18);
        loan.mint(liquidator, 5000e18);
        coll.mint(alice, 10000e18);
        coll.mint(bob, 10000e18);

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        coll.approve(address(market), type(uint256).max);
        vm.stopPrank();

        vm.startPrank(bob);
        loan.approve(address(market), type(uint256).max);
        coll.approve(address(market), type(uint256).max);
        vm.stopPrank();

        vm.startPrank(liquidator);
        loan.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testMultiUserInterestDistribution() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(bob);
        market.supply(500e18);

        vm.prank(alice);
        market.supplyCollateral(2000e18);
        vm.prank(alice);
        market.borrow(400e18);

        uint256 aliceSupplyBefore = market.userSupplyAssets(alice);
        uint256 bobSupplyBefore = market.userSupplyAssets(bob);

        vm.warp(block.timestamp + 90 days);
        market.accrueInterest();

        uint256 aliceAfter = market.userSupplyAssets(alice);
        uint256 bobAfter = market.userSupplyAssets(bob);

        assertGt(aliceAfter, aliceSupplyBefore);
        assertGt(bobAfter, bobSupplyBefore);
        // Alice supplied more, so her absolute interest is higher (proportional)
        assertGt(aliceAfter - aliceSupplyBefore, bobAfter - bobSupplyBefore);
    }

    function testShareRoundingDoesNotBreakHealth() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);
        vm.prank(alice);
        market.borrow(1); // tiny borrow to test rounding

        assertGe(market.healthFactor(alice), 1e18);
        assertGt(market.userBorrowAssets(alice), 0);
    }

    function testFlashPremiumOnSmallAmount() public {
        vm.prank(alice);
        market.supply(100e18);

        FlashReceiver receiver = new FlashReceiver(address(market), address(loan));
        loan.mint(address(receiver), 1e18);

        uint256 before = market.protocolReserves();
        market.flashLoan(address(receiver), 10e18, "");
        uint256 premium = market.getFlashLoanPremium(10e18);
        assertEq(market.protocolReserves(), before + premium);
        assertEq(premium, 0.009e18); // 9 bps of 10
    }

    function testLiquidationAfterEModeToggle() public {
        market.setEMode(0.9e18);
        vm.prank(alice);
        market.supply(2000e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);
        vm.prank(alice);
        market.borrow(800e18); // healthy under 90%

        // Drop price to make unhealthy
        oracle.setPrice(0.7e18);
        assertLt(market.healthFactor(alice), 1e18);

        uint256 collBefore = market.collateralBalance(alice);
        uint256 repay = 200e18;
        vm.prank(liquidator);
        market.liquidate(alice, repay);

        assertLt(market.collateralBalance(alice), collBefore);
        assertLt(market.userBorrowAssets(alice), 800e18);
        assertGe(market.healthFactor(alice), 1e18); // should be healthier after
    }

    function testAvailableToBorrowRespectsDebtCeiling() public {
        market.setDebtCeiling(300e18);
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(5000e18);

        uint256 avail = market.getAvailableToBorrow(alice);
        assertLe(avail, 300e18);

        vm.prank(alice);
        market.borrow(250e18);
        avail = market.getAvailableToBorrow(alice);
        assertLe(avail, 50e18);
    }

    function testPartialRepayImprovesHF() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);
        vm.prank(alice);
        market.borrow(700e18);

        uint256 hfBefore = market.healthFactor(alice);
        vm.prank(alice);
        market.repay(200e18);
        uint256 hfAfter = market.healthFactor(alice);
        assertGt(hfAfter, hfBefore);
    }
}

contract FlashReceiver {
    address market;
    address token;
    constructor(address _m, address _t) {
        market = _m;
        token = _t;
    }
    function onFlashLoan(address, uint256 amount, uint256 premium, bytes calldata) external returns (bytes32) {
        IERC20(token).approve(market, amount + premium);
        return keccak256("ok");
    }
}
