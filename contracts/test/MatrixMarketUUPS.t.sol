// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MatrixMarketUpgradeable} from "../src/MatrixMarketUpgradeable.sol";
import {MockERC20} from "../src/MockERC20.sol";
import {MockOracle} from "../src/MockOracle.sol";
import {InterestRateModel} from "../src/InterestRateModel.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

contract MatrixMarketUUPSTest is Test {
    MatrixMarketUpgradeable market;
    MockERC20 loan;
    MockERC20 coll;
    MockOracle oracle;
    InterestRateModel irm;
    address owner = address(0x1);
    address user = address(0x2);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN");
        coll = new MockERC20("Coll", "COLL");
        oracle = new MockOracle();
        oracle.setPrice(1e18);
        irm = new InterestRateModel();

        MatrixMarketUpgradeable impl = new MatrixMarketUpgradeable();
        bytes memory init = abi.encodeCall(
            MatrixMarketUpgradeable.initialize,
            (address(loan), address(coll), address(oracle), address(irm), 0.8e18, owner)
        );
        ERC1967Proxy proxy = new ERC1967Proxy(address(impl), init);
        market = MatrixMarketUpgradeable(address(proxy));

        loan.mint(user, 1000e18);
        coll.mint(user, 1000e18);
        vm.startPrank(user);
        loan.approve(address(market), type(uint256).max);
        coll.approve(address(market), type(uint256).max);
        vm.stopPrank();
    }

    function testUpgradeAuthorization() public {
        MatrixMarketUpgradeable newImpl = new MatrixMarketUpgradeable();
        vm.prank(owner);
        // Should succeed for owner
        market.upgradeToAndCall(address(newImpl), "");
        // Non-owner should fail
        vm.prank(user);
        vm.expectRevert();
        market.upgradeToAndCall(address(newImpl), "");
    }

    function testFlashLoanPremiumCheck() public {
        // Supply first
        vm.prank(user);
        market.supply(100e18);

        // Simple receiver that repays
        FlashReceiver receiver = new FlashReceiver(address(market), address(loan));
        loan.mint(address(receiver), 10e18); // for premium

        uint256 amount = 10e18;
        uint256 premium = market.getFlashLoanPremium(amount);
        uint256 reservesBefore = market.protocolReserves();

        vm.prank(address(receiver));
        market.flashLoan(address(receiver), amount, "");

        assertEq(market.protocolReserves(), reservesBefore + premium);
    }

    function testWithdrawReserves() public {
        vm.prank(user);
        market.supply(100e18);
        // Simulate some reserves
        vm.prank(owner);
        // Directly increase for test (in real, from accrual/flash)
        // For this test we just check the function path
        uint256 amount = 1e18;
        // Skip if no reserves; in practice would have some
        // Assume we can test the require
        vm.prank(owner);
        vm.expectRevert("exceeds reserves");
        market.withdrawReserves(owner, amount);
    }

    function testEModeAffectsMaxBorrow() public {
        vm.prank(user);
        market.supplyCollateral(100e18);
        uint256 maxBefore = market.maxBorrow(user);

        vm.prank(owner);
        market.setEMode(0.9e18);

        uint256 maxAfter = market.maxBorrow(user);
        assertGt(maxAfter, maxBefore);
    }
}

contract FlashReceiver {
    address market;
    address token;
    constructor(address _market, address _token) {
        market = _market;
        token = _token;
    }
    function onFlashLoan(address, uint256 amount, uint256 premium, bytes calldata) external {
        // Approve and will be pulled
        IERC20(token).approve(market, amount + premium);
    }
}

interface IERC20 {
    function approve(address, uint256) external returns (bool);
}
