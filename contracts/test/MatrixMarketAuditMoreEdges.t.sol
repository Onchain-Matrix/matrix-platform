// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MatrixMarketUpgradeable.sol";
import "../src/MatrixFactory.sol";
import "../src/InterestRateModel.sol";
import "../src/MockOracle.sol";
import "../src/MockERC20.sol";
import "../src/FlashLoanReceiver.sol";

contract MatrixMarketAuditMoreEdgesTest is Test {
    MatrixMarketUpgradeable market;
    MatrixFactory factory;
    InterestRateModel irm;
    MockOracle oracle;
    MockERC20 loan;
    MockERC20 collateral;
    MockERC20 coll2;
    FlashLoanReceiver receiver;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);

    function setUp() public {
        loan = new MockERC20("Loan", "LOAN", 18);
        collateral = new MockERC20("Collateral", "COLL", 18);
        coll2 = new MockERC20("Coll2", "C2", 18);
        oracle = new MockOracle(1e18);
        irm = new InterestRateModel(0.8e18, 0, 0.04e18 / 365 days, 0.6e18 / 365 days);

        MatrixMarketUpgradeable impl = new MatrixMarketUpgradeable();
        factory = new MatrixFactory(address(impl), address(this));

        market = new MatrixMarketUpgradeable();
        market.initialize(address(loan), address(collateral), address(oracle), address(irm), 0.80e18, address(this));

        loan.mint(alice, 10_000_000e18);
        collateral.mint(alice, 10_000_000e18);
        loan.mint(bob, 10_000_000e18);
        collateral.mint(bob, 10_000_000e18);
        coll2.mint(alice, 1_000_000e18);

        vm.startPrank(alice);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();
        vm.startPrank(bob);
        loan.approve(address(market), type(uint256).max);
        collateral.approve(address(market), type(uint256).max);
        vm.stopPrank();

        receiver = new FlashLoanReceiver(address(market));
        loan.mint(address(receiver), 1_000_000e18);
        vm.prank(address(receiver));
        loan.approve(address(market), type(uint256).max);
    }

    function testZeroReserveFactorRoutesAllInterestToSuppliers() public {
        market.setReserveFactor(0);
        vm.prank(alice);
        market.supply(1000e18);
        vm.prank(alice);
        market.supplyCollateral(2000e18);
        vm.prank(alice);
        market.borrow(500e18);

        uint256 supplyBefore = market.totalSupplyAssets();
        vm.warp(block.timestamp + 90 days);
        market.accrueInterest();
        assertEq(market.protocolReserves(), 0);
        assertGt(market.totalSupplyAssets(), supplyBefore);
    }

    function testMaxReserveFactorAllowed() public {
        market.setReserveFactor(0.5e18);
        assertEq(market.reserveFactor(), 0.5e18);
        vm.expectRevert("rf too high");
        market.setReserveFactor(0.51e18);
    }

    function testExactWithdrawReservesEqualsAvailableLiquidity() public {
        // Generate some reserves via flash
        vm.prank(alice);
        market.supply(1000e18);
        uint256 amount = 100e18;
        receiver.executeFlash(amount, "");
        uint256 reserves = market.protocolReserves();
        assertGt(reserves, 0);

        uint256 avail = market.availableLiquidity();
        uint256 withdrawAmt = reserves < avail ? reserves : avail;
        market.withdrawReserves(address(this), withdrawAmt);
        assertEq(market.protocolReserves(), reserves - withdrawAmt);
    }

    function testEModeDoesNotOverrideDebtCeiling() public {
        market.setEMode(0.93e18);
        market.setDebtCeiling(300e18);
        vm.prank(alice);
        market.supply(2000e18);
        vm.prank(alice);
        market.supplyCollateral(1000e18);
        vm.prank(alice);
        market.borrow(300e18);
        vm.prank(alice);
        vm.expectRevert("debt ceiling");
        market.borrow(1);
    }

    function testFlashPremiumIndependentOfReserveFactor() public {
        market.setReserveFactor(0.4e18);
        vm.prank(alice);
        market.supply(1000e18);
        uint256 before = market.protocolReserves();
        uint256 premium = market.getFlashLoanPremium(50e18);
        receiver.executeFlash(50e18, "");
        assertEq(market.protocolReserves(), before + premium);
    }

    function testFactoryMultiMarketIsolation() public {
        address m2 = factory.deployMarketFull(
            address(loan),
            address(coll2),
            address(oracle),
            address(irm),
            0.7e18,
            0.15e18,
            0, 0, 0,
            0.88e18
        );
        assertTrue(factory.isMarket(m2));
        assertEq(factory.marketCount(), 1);

        // Markets are independent
        MatrixMarketUpgradeable market2 = MatrixMarketUpgradeable(m2);
        assertEq(market2.reserveFactor(), 0.15e18);
        assertTrue(market2.eModeEnabled());
        assertEq(market.reserveFactor(), 0.1e18); // original default
        assertFalse(market.eModeEnabled());
    }

    function testGetAllMarketsFullInfoBatch() public {
        factory.deployMarketFull(address(loan), address(coll2), address(oracle), address(irm), 0.75e18, 0.1e18, 0, 0, 0, 0);
        (address[] memory markets, , , , , bool[] memory eModes, , , , , , ) = factory.getAllMarketsFullInfo();
        assertEq(markets.length, 1);
        assertFalse(eModes[0]);
    }
}
