// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/MockERC20.sol";
import "../src/MockOracle.sol";
import "../src/InterestRateModel.sol";
import "../src/FlashLoanReceiver.sol";

contract MatrixMarketAuditFlashMoreTest is Test {
    MatrixMarketUpgradeable market;
    MockERC20 loan;
    MockERC20 coll;
    MockOracle oracle;
    InterestRateModel irm;
    FlashLoanReceiver receiver;

    address owner = address(0x1);
    address supplier = address(0x2);

    function setUp() public {
        loan = new MockERC20("USDC", "USDC", 18);
        coll = new MockERC20("RWA", "RWA", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel();
        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(coll), address(oracle), address(irm), 0.75e18, owner);
        receiver = new FlashLoanReceiver();

        loan.mint(supplier, 10_000e18);
        vm.startPrank(supplier);
        loan.approve(address(market), type(uint256).max);
        market.supply(5_000e18);
        vm.stopPrank();
    }

    function testFlashExactPremiumAndReserves() public {
        uint256 amt = 100e18;
        uint256 premium = market.getFlashLoanPremium(amt);
        assertEq(premium, (amt * 9) / 10_000);

        uint256 reservesBefore = market.protocolReserves();
        uint256 liqBefore = market.availableLiquidity();

        vm.prank(supplier);
        loan.transfer(address(receiver), premium); // fund premium
        vm.prank(address(receiver));
        loan.approve(address(market), type(uint256).max);

        market.flashLoan(address(receiver), amt, "");

        assertEq(market.protocolReserves(), reservesBefore + premium);
        assertEq(market.availableLiquidity(), liqBefore); // net liquidity unchanged (premium to reserves)
    }

    function testFlashExceedsAvailableLiquidityReverts() public {
        uint256 tooMuch = market.availableLiquidity() + 1;
        vm.expectRevert("insufficient liquidity");
        market.flashLoan(address(receiver), tooMuch, "");
    }

    function testFlashZeroAmountReverts() public {
        vm.expectRevert("zero");
        market.flashLoan(address(receiver), 0, "");
    }

    function testFlashWhenPausedReverts() public {
        vm.prank(owner);
        market.setPaused(true);
        vm.expectRevert("paused");
        market.flashLoan(address(receiver), 10e18, "");
    }

    function testSymbolsAndDetailsConsistent() public {
        (string memory ls, string memory cs) = market.getSymbols();
        assertEq(ls, "USDC");
        assertEq(cs, "RWA");

        (address l, address c, string memory ls2, string memory cs2, , , , ) = market.getMarketDetails();
        assertEq(l, address(loan));
        assertEq(c, address(coll));
        assertEq(ls2, ls);
        assertEq(cs2, cs);
    }
}
