// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

/**
 * @title MatrixMarketAuditFinal
 * @notice Final audit-oriented tests for edge cases: exact utilization cap, multi-user share consistency under interest,
 *         flash loan balance + premium invariant, e-mode disable while unhealthy, pause blocks liquidate, debt ceiling exact.
 */
contract MatrixMarketAuditFinalTest is Test {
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

        loan.mint(alice, 100000e18);
        loan.mint(bob, 100000e18);
        loan.mint(liquidator, 50000e18);
        coll.mint(alice, 100000e18);
        coll.mint(bob, 100000e18);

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

    function testUtilizationCapExact() public {
        vm.prank(alice);
        market.supply(1000e18);
        // 95% of 1000 = 950
        vm.prank(alice);
        market.supplyCollateral(2000e18);
        vm.prank(alice);
        market.borrow(950e18);
        assertEq(market.getUtilization(), 0.95e18);

        vm.expectRevert("utilization cap");
        vm.prank(alice);
        market.borrow(1);
    }

    function testMultiUserShareConsistencyAfterInterest() public {
        vm.prank(alice);
        market.supply(2000e18);
        vm.prank(bob);
        market.supply(1000e18);

        vm.prank(alice);
        market.supplyCollateral(5000e18);
        vm.prank(alice);
        market.borrow(1500e18);

        uint256 aliceShares = market.supplyShares(alice);
        uint256 bobShares = market.supplyShares(bob);
        uint256 totalShares = market.totalSupplyShares();
        assertEq(aliceShares + bobShares, totalShares);

        vm.warp(block.timestamp + 180 days);
        market.accrueInterest();

        // Shares unchanged; assets grow proportionally
        assertEq(market.supplyShares(alice), aliceShares);
        assertEq(market.supplyShares(bob), bobShares);
        assertEq(market.totalSupplyShares(), totalShares);

        uint256 aliceAssets = market.userSupplyAssets(alice);
        uint256 bobAssets = market.userSupplyAssets(bob);
        // Ratio preserved approximately (allow small rounding)
        assertApproxEqRel(aliceAssets * 1e18 / bobAssets, 2e18, 0.001e18);
    }

    function testFlashLoanBalanceAndPremiumInvariant() public {
        vm.prank(alice);
        market.supply(5000e18);

        FlashReceiver receiver = new FlashReceiver(address(market), address(loan));
        loan.mint(address(receiver), 100e18);

        uint256 balBefore = loan.balanceOf(address(market));
        uint256 reservesBefore = market.protocolReserves();
        uint256 amount = 1000e18;
        uint256 premium = market.getFlashLoanPremium(amount);

        market.flashLoan(address(receiver), amount, "");

        assertEq(loan.balanceOf(address(market)), balBefore + premium);
        assertEq(market.protocolReserves(), reservesBefore + premium);
    }

    function testEModeDisableWhileUnhealthy() public {
        market.setEMode(0.9e18);
        vm.prank(alice);
        market.supply(2000e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);
        vm.prank(alice);
        market.borrow(850e18); // healthy under 90%

        oracle.setPrice(0.85e18);
        assertLt(market.healthFactor(alice), 1e18);

        // Owner can still disable e-mode even if positions become worse
        market.setEMode(0);
        assertEq(market.getEffectiveLLTV(), 0.8e18);
        assertLt(market.healthFactor(alice), 1e18); // still unhealthy
    }

    function testPauseBlocksLiquidate() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);
        vm.prank(alice);
        market.borrow(900e18);

        oracle.setPrice(0.5e18);
        assertLt(market.healthFactor(alice), 1e18);

        market.setPaused(true);
        vm.expectRevert("paused");
        vm.prank(liquidator);
        market.liquidate(alice, 100e18);
    }

    function testDebtCeilingExact() public {
        market.setDebtCeiling(500e18);
        vm.prank(alice);
        market.supply(2000e18);
        vm.prank(alice);
        market.supplyCollateral(5000e18);

        vm.prank(alice);
        market.borrow(500e18);
        assertEq(market.totalBorrowAssets(), 500e18);

        vm.expectRevert("debt ceiling");
        vm.prank(alice);
        market.borrow(1);
    }

    function testAvailableToBorrowZeroWhenAtUtilCap() public {
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(2000e18);
        vm.prank(alice);
        market.borrow(950e18);

        assertEq(market.getAvailableToBorrow(alice), 0);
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
