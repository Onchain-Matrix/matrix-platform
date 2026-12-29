// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";

contract FlashReceiver is MatrixMarketUpgradeable.IFlashLoanReceiver {
    MatrixMarketUpgradeable public market;
    IERC20 public loan;
    bool public shouldFail;

    constructor(MatrixMarketUpgradeable _market, IERC20 _loan) {
        market = _market;
        loan = _loan;
    }

    function executeOperation(
        address asset,
        uint256 amount,
        uint256 premium,
        address,
        bytes calldata
    ) external returns (bool) {
        require(msg.sender == address(market), "not market");
        require(asset == address(loan), "wrong asset");
        if (shouldFail) return false;
        // Repay with premium (assume receiver has extra or we mint for test)
        uint256 repay = amount + premium;
        loan.approve(address(market), repay);
        return true;
    }

    function setFail(bool f) external {
        shouldFail = f;
    }
}

contract MatrixMarketFlashAndReservesTest is Test {
    MatrixMarketUpgradeable market;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;
    FlashReceiver receiver;

    address alice = address(0xA11CE);
    address owner = address(this);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.86e18, owner);

        loan.mint(alice, 1000e18);
        collateral.mint(alice, 1000e18);
        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();

        receiver = new FlashReceiver(market, loan);
        loan.mint(address(receiver), 100e18); // for premiums
    }

    function testFlashLoanSuccess() public {
        vm.prank(alice);
        market.supply(100e18);

        uint256 amount = 10e18;
        uint256 premium = market.getFlashLoanPremium(amount);
        assertEq(premium, (amount * 9) / 10000);

        uint256 reservesBefore = market.protocolReserves();
        market.flashLoan(address(receiver), amount, "");
        assertEq(market.protocolReserves(), reservesBefore + premium);
        assertEq(loan.balanceOf(address(market)), 100e18 + premium); // original supply + premium
    }

    function testFlashLoanInsufficientLiquidity() public {
        vm.expectRevert("insufficient liquidity");
        market.flashLoan(address(receiver), 1e18, "");
    }

    function testFlashLoanCallbackFail() public {
        vm.prank(alice);
        market.supply(100e18);
        receiver.setFail(true);
        vm.expectRevert("callback failed");
        market.flashLoan(address(receiver), 10e18, "");
    }

    function testDebtCeilingEnforced() public {
        market.setDebtCeiling(30e18);
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(30e18);
        vm.prank(alice);
        vm.expectRevert("debt ceiling");
        market.borrow(1);
    }

    function testReservesFromInterest() public {
        vm.prank(alice);
        market.supply(100e18);
        vm.prank(alice);
        market.supplyCollateral(200e18);
        vm.prank(alice);
        market.borrow(50e18);

        uint256 reservesBefore = market.protocolReserves();
        vm.warp(block.timestamp + 365 days);
        market.accrueInterest();
        assertGt(market.protocolReserves(), reservesBefore);
    }
}
