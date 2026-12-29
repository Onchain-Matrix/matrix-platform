// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockOracle} from "../src/MockOracle.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {FlashLoanReceiver} from "../src/FlashLoanReceiver.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

contract MatrixMarketAuditFlashTest is Test {
    MatrixMarketUpgradeable market;
    MockERC20 loan;
    MockERC20 coll;
    MockOracle oracle;
    InterestRateModel irm;
    FlashLoanReceiver receiver;
    address owner = address(0x1);
    address user = address(0x2);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        coll = new MockERC20("Coll", "COLL", 18);
        oracle = new MockOracle();
        oracle.setPrice(1e18);
        irm = new InterestRateModel();

        MatrixMarketUpgradeable impl = new MatrixMarketUpgradeable();
        bytes memory init = abi.encodeCall(
            MatrixMarketUpgradeable.initialize,
            (address(loan), address(coll), address(oracle), address(irm), 0.8e18, owner)
        );
        market = MatrixMarketUpgradeable(address(new ERC1967Proxy(address(impl), init)));

        receiver = new FlashLoanReceiver(address(market));

        // Fund market with liquidity
        loan.mint(address(this), 1000e18);
        loan.approve(address(market), type(uint256).max);
        market.supply(500e18);

        // Fund receiver for premium
        loan.mint(address(receiver), 10e18);
        vm.prank(address(receiver));
        loan.approve(address(market), type(uint256).max);
    }

    function testFlashPremiumExact() public {
        uint256 amount = 100e18;
        uint256 expectedPremium = (amount * 9) / 10000;
        assertEq(market.getFlashLoanPremium(amount), expectedPremium);

        uint256 reservesBefore = market.protocolReserves();
        market.flashLoan(address(receiver), amount, "");
        assertEq(market.protocolReserves(), reservesBefore + expectedPremium);
    }

    function testFlashInsufficientLiquidity() public {
        uint256 amount = 1000e18; // more than available
        vm.expectRevert("insufficient liquidity");
        market.flashLoan(address(receiver), amount, "");
    }

    function testFlashZeroAmount() public {
        vm.expectRevert("zero");
        market.flashLoan(address(receiver), 0, "");
    }

    function testFlashCallbackFailure() public {
        // Deploy a bad receiver that reverts
        address bad = address(0xdead);
        vm.expectRevert("callback failed");
        market.flashLoan(bad, 10e18, "");
    }

    function testFlashPaused() public {
        vm.prank(owner);
        market.setPaused(true);
        vm.expectRevert("paused");
        market.flashLoan(address(receiver), 10e18, "");
    }
}
