// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

/**
 * @title MatrixMarketCoreParity
 * @notice Additional audit-oriented tests covering core parity features:
 *         index consistency after partial actions, e-mode + util cap interaction,
 *         flash premium exact pull, distance accuracy under e-mode, and reserve withdrawal edge.
 */
contract MatrixMarketCoreParityTest is Test {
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
        market.initialize(address(loan), address(coll), address(oracle), address(irm), 0.8e18, owner);

        loan.mint(user, 10000e18);
        coll.mint(user, 10000e18);
        vm.startPrank(user);
        loan.approve(address(market), type(uint256).max);
        coll.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testIndexConsistentAfterPartialRepay() public {
        vm.prank(user);
        market.supply(1000e18);
        vm.prank(user);
        market.supplyCollateral(2000e18);
        vm.prank(user);
        market.borrow(400e18);

        uint256 sharesBefore = market.borrowShares(user);
        vm.prank(user);
        market.repay(100e18);
        uint256 sharesAfter = market.borrowShares(user);

        assertLt(sharesAfter, sharesBefore);
        assertApproxEqAbs(market.userBorrowAssets(user), 300e18, 1e15);
    }

    function testEModeAndUtilCapInteraction() public {
        market.setEMode(0.9e18);
        vm.prank(user);
        market.supply(1000e18);
        vm.prank(user);
        market.supplyCollateral(5000e18); // high coll so HF not limiting

        // Can borrow up to 95% util
        vm.prank(user);
        market.borrow(950e18);
        assertEq(market.getUtilization(), 0.95e18);

        vm.prank(user);
        vm.expectRevert("utilization cap");
        market.borrow(1);
    }

    function testDistanceUnderEMode() public {
        market.setEMode(0.9e18);
        vm.prank(user);
        market.supplyCollateral(1000e18);
        vm.prank(user);
        market.borrow(400e18); // under 90%

        uint256 dist = market.getDistanceToLiquidation(user);
        assertGt(dist, 0);
        // With e-mode higher LLTV, distance should be larger than without
        market.setEMode(0);
        uint256 distBase = market.getDistanceToLiquidation(user);
        assertGt(dist, distBase);
    }

    function testFlashPremiumExactPull() public {
        vm.prank(user);
        market.supply(1000e18);

        FlashTestReceiver receiver = new FlashTestReceiver(address(market), address(loan));
        loan.mint(address(receiver), 10e18); // extra for premium

        uint256 reservesBefore = market.protocolReserves();
        market.flashLoan(address(receiver), 100e18, "");

        assertEq(market.protocolReserves(), reservesBefore + 0.09e18);
        assertEq(loan.balanceOf(address(market)), 1000e18 + 0.09e18); // premium stayed
    }

    function testReserveWithdrawalAfterAccrual() public {
        vm.prank(user);
        market.supply(1000e18);
        vm.prank(user);
        market.supplyCollateral(2000e18);
        vm.prank(user);
        market.borrow(500e18);

        vm.warp(block.timestamp + 30 days);
        market.accrueInterest();

        uint256 reserves = market.protocolReserves();
        assertGt(reserves, 0);

        uint256 balBefore = loan.balanceOf(owner);
        market.withdrawReserves(owner, reserves / 2);
        assertEq(market.protocolReserves(), reserves - reserves / 2);
        assertEq(loan.balanceOf(owner), balBefore + reserves / 2);
    }

    function testGetAvailableToBorrowMinOfAll() public {
        vm.prank(user);
        market.supply(1000e18);
        vm.prank(user);
        market.supplyCollateral(200e18); // low coll so HF limits

        uint256 byHF = market.maxBorrow(user);
        uint256 avail = market.getAvailableToBorrow(user);
        assertEq(avail, byHF); // HF is the tightest

        // Raise coll, then util becomes tight
        vm.prank(user);
        market.supplyCollateral(5000e18);
        avail = market.getAvailableToBorrow(user);
        assertApproxEqAbs(avail, 950e18, 1e16); // ~95% of supply
    }
}

contract FlashTestReceiver {
    address public market;
    address public token;

    constructor(address _m, address _t) {
        market = _m;
        token = _t;
    }

    function onFlashLoan(address, uint256 amount, uint256 premium, bytes calldata) external returns (bytes32) {
        require(msg.sender == market);
        IERC20(token).approve(market, amount + premium);
        return keccak256("ok");
    }
}
