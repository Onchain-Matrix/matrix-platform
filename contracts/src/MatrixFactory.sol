// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {MatrixMarketUpgradeable} from "./MatrixMarketUpgradeable.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

/**
 * @title MatrixFactory
 * @notice Deploys isolated MatrixMarketUpgradeable proxies for different collateral tokens.
 * One market per collateral/loan pair. Owner-controlled. Supports multi-market deployments.
 * After deploy, update frontend address book / markets.ts.
 * Tracks all deployed markets for discovery. Supports post-deploy parameter setting including e-mode.
 * Includes deployMarketFull for one-shot configuration of RF, caps, debt ceiling, and e-mode.
 * Batch views for efficient frontend risk dashboards.
 * Aggregate reserves view for protocol-wide risk monitoring.
 * Batch symbols view for efficient multi-market discovery and UI labeling.
 * Batch utilization and rates for richer multi-market overview.
 * Aggregate available liquidity and emergency pauseAll for operational readiness.
 * Batch available liquidity for multi-market risk dashboards.
 * New: risk overview batch (isolation flags, available under ceiling) + isolation setter for multi-market ops.
 */
contract MatrixFactory {
    address public immutable implementation;
    address public owner;

    address[] public deployedMarkets;
    mapping(address => bool) public isMarket;

    event MarketDeployed(address indexed market, address loanToken, address collateralToken, uint256 lltv);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event MarketsPaused(bool paused);
    event MarketIsolationSet(address indexed market, bool enabled);

    constructor(address _implementation, address _owner) {
        implementation = _implementation;
        owner = _owner;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "only owner");
        _;
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "zero");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    function deployMarket(
        address loanToken,
        address collateralToken,
        address oracle,
        address irm,
        uint256 lltv
    ) external onlyOwner returns (address market) {
        bytes memory initData = abi.encodeCall(
            MatrixMarketUpgradeable.initialize,
            (loanToken, collateralToken, oracle, irm, lltv, owner)
        );
        market = address(new ERC1967Proxy(implementation, initData));
        deployedMarkets.push(market);
        isMarket[market] = true;
        emit MarketDeployed(market, loanToken, collateralToken, lltv);
    }

    /// @notice Deploy with custom reserve factor and caps post-init (owner of market is factory owner)
    function deployMarketWithParams(
        address loanToken,
        address collateralToken,
        address oracle,
        address irm,
        uint256 lltv,
        uint256 reserveFactor,
        uint256 supplyCap,
        uint256 borrowCap,
        uint256 debtCeiling
    ) external onlyOwner returns (address market) {
        market = deployMarket(loanToken, collateralToken, oracle, irm, lltv);
        MatrixMarketUpgradeable(market).setReserveFactor(reserveFactor);
        MatrixMarketUpgradeable(market).setCaps(supplyCap, borrowCap);
        MatrixMarketUpgradeable(market).setDebtCeiling(debtCeiling);
    }

    /// @notice Deploy and immediately enable e-mode with higher LLTV for correlated assets
    function deployMarketWithEMode(
        address loanToken,
        address collateralToken,
        address oracle,
        address irm,
        uint256 lltv,
        uint256 eModeLLTV
    ) external onlyOwner returns (address market) {
        market = deployMarket(loanToken, collateralToken, oracle, irm, lltv);
        if (eModeLLTV > 0) {
            MatrixMarketUpgradeable(market).setEMode(eModeLLTV);
        }
    }

    /// @notice One-shot deploy with full risk parameters: RF, caps, debt ceiling, and optional e-mode.
    /// Ideal for RWA markets and mainnet readiness.
    function deployMarketFull(
        address loanToken,
        address collateralToken,
        address oracle,
        address irm,
        uint256 lltv,
        uint256 reserveFactor,
        uint256 supplyCap,
        uint256 borrowCap,
        uint256 debtCeiling,
        uint256 eModeLLTV
    ) external onlyOwner returns (address market) {
        market = deployMarket(loanToken, collateralToken, oracle, irm, lltv);
        if (reserveFactor > 0) {
            MatrixMarketUpgradeable(market).setReserveFactor(reserveFactor);
        }
        if (supplyCap > 0 || borrowCap > 0) {
            MatrixMarketUpgradeable(market).setCaps(supplyCap, borrowCap);
        }
        if (debtCeiling > 0) {
            MatrixMarketUpgradeable(market).setDebtCeiling(debtCeiling);
        }
        if (eModeLLTV > 0) {
            MatrixMarketUpgradeable(market).setEMode(eModeLLTV);
        }
    }

    /// @notice Enable isolation mode on an existing market (debt ceiling becomes isolation limit).
    function setMarketIsolationMode(address market, bool enabled) external onlyOwner {
        require(isMarket[market], "not a factory market");
        MatrixMarketUpgradeable(market).setIsolationMode(enabled);
        emit MarketIsolationSet(market, enabled);
    }

    /// @notice Emergency pause/unpause all markets. Owner only.
    function pauseAll(bool _paused) external onlyOwner {
        uint256 n = deployedMarkets.length;
        for (uint256 i = 0; i < n; i++) {
            MatrixMarketUpgradeable(deployedMarkets[i]).setPaused(_paused);
        }
        emit MarketsPaused(_paused);
    }

    function getDeployedMarkets() external view returns (address[] memory) {
        return deployedMarkets;
    }

    function marketCount() external view returns (uint256) {
        return deployedMarkets.length;
    }

    function getMarketDetails(address market) external view returns (
        address loan,
        address coll,
        uint256 lltv,
        bool eMode,
        uint256 rf
    ) {
        MatrixMarketUpgradeable m = MatrixMarketUpgradeable(market);
        loan = m.loanToken();
        coll = m.collateralToken();
        lltv = m.getEffectiveLLTV();
        eMode = m.eModeEnabled();
        rf = m.reserveFactor();
    }

    /// @notice Richer view for risk dashboards and frontend discovery.
    function getFullMarketInfo(address market) external view returns (
        address loan,
        address coll,
        uint256 baseLltv,
        uint256 effectiveLltv,
        bool eMode,
        uint256 rf,
        uint256 supplyCap,
        uint256 borrowCap,
        uint256 debtCeiling,
        uint256 reserves,
        bool paused
    ) {
        MatrixMarketUpgradeable m = MatrixMarketUpgradeable(market);
        loan = address(m.loanToken());
        coll = address(m.collateralToken());
        baseLltv = m.baseLLTV();
        effectiveLltv = m.getEffectiveLLTV();
        eMode = m.eModeEnabled();
        rf = m.reserveFactor();
        supplyCap = m.supplyCap();
        borrowCap = m.borrowCap();
        debtCeiling = m.debtCeiling();
        reserves = m.protocolReserves();
        paused = m.paused();
    }

    /// @notice Batch version for efficient frontend multi-market risk dashboards.
    /// Returns parallel arrays of full info for all deployed markets.
    function getAllMarketsFullInfo() external view returns (
        address[] memory markets,
        address[] memory loans,
        address[] memory colls,
        uint256[] memory baseLltvs,
        uint256[] memory effectiveLltvs,
        bool[] memory eModes,
        uint256[] memory rfs,
        uint256[] memory supplyCaps,
        uint256[] memory borrowCaps,
        uint256[] memory debtCeilings,
        uint256[] memory reservesList,
        bool[] memory pausedList
    ) {
        uint256 n = deployedMarkets.length;
        markets = new address[](n);
        loans = new address[](n);
        colls = new address[](n);
        baseLltvs = new uint256[](n);
        effectiveLltvs = new uint256[](n);
        eModes = new bool[](n);
        rfs = new uint256[](n);
        supplyCaps = new uint256[](n);
        borrowCaps = new uint256[](n);
        debtCeilings = new uint256[](n);
        reservesList = new uint256[](n);
        pausedList = new bool[](n);

        for (uint256 i = 0; i < n; i++) {
            address mAddr = deployedMarkets[i];
            markets[i] = mAddr;
            MatrixMarketUpgradeable m = MatrixMarketUpgradeable(mAddr);
            loans[i] = address(m.loanToken());
            colls[i] = address(m.collateralToken());
            baseLltvs[i] = m.baseLLTV();
            effectiveLltvs[i] = m.getEffectiveLLTV();
            eModes[i] = m.eModeEnabled();
            rfs[i] = m.reserveFactor();
            supplyCaps[i] = m.supplyCap();
            borrowCaps[i] = m.borrowCap();
            debtCeilings[i] = m.debtCeiling();
            reservesList[i] = m.protocolReserves();
            pausedList[i] = m.paused();
        }
    }

    /// @notice Convenience for frontend discovery: returns token symbols for a market.
    function getMarketSymbols(address market) external view returns (string memory loanSymbol, string memory collSymbol) {
        return MatrixMarketUpgradeable(market).getSymbols();
    }

    /// @notice Batch symbols for all deployed markets — efficient for selector and overview cards.
    function getAllMarketSymbols() external view returns (
        string[] memory loanSymbols,
        string[] memory collSymbols
    ) {
        uint256 n = deployedMarkets.length;
        loanSymbols = new string[](n);
        collSymbols = new string[](n);
        for (uint256 i = 0; i < n; i++) {
            (loanSymbols[i], collSymbols[i]) = MatrixMarketUpgradeable(deployedMarkets[i]).getSymbols();
        }
    }

    /// @notice Sum of protocolReserves across all deployed markets for aggregate risk monitoring.
    function getAggregateReserves() external view returns (uint256 total) {
        uint256 n = deployedMarkets.length;
        for (uint256 i = 0; i < n; i++) {
            total += MatrixMarketUpgradeable(deployedMarkets[i]).protocolReserves();
        }
    }

    /// @notice Sum of available liquidity across all markets.
    function getAggregateAvailableLiquidity() external view returns (uint256 total) {
        uint256 n = deployedMarkets.length;
        for (uint256 i = 0; i < n; i++) {
            total += MatrixMarketUpgradeable(deployedMarkets[i]).availableLiquidity();
        }
    }

    /// @notice Batch available liquidity for all markets — useful for multi-market risk dashboards and capacity overview.
    function getAllMarketsAvailableLiquidity() external view returns (uint256[] memory availableList) {
        uint256 n = deployedMarkets.length;
        availableList = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            availableList[i] = MatrixMarketUpgradeable(deployedMarkets[i]).availableLiquidity();
        }
    }

    /// @notice Batch utilization and rates for multi-market overview dashboards.
    function getAllMarketsUtilization() external view returns (
        uint256[] memory utils,
        uint256[] memory supplyRates,
        uint256[] memory borrowRates
    ) {
        uint256 n = deployedMarkets.length;
        utils = new uint256[](n);
        supplyRates = new uint256[](n);
        borrowRates = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            MatrixMarketUpgradeable m = MatrixMarketUpgradeable(deployedMarkets[i]);
            utils[i] = m.getUtilization();
            (borrowRates[i], supplyRates[i]) = m.getRates();
        }
    }

    /// @notice Batch risk overview: isolation flags, available under debt ceiling, and util for dashboard heatmaps.
    function getAllMarketsRiskOverview() external view returns (
        address[] memory markets,
        bool[] memory isolationModes,
        uint256[] memory availableUnderCeilings,
        uint256[] memory utils
    ) {
        uint256 n = deployedMarkets.length;
        markets = new address[](n);
        isolationModes = new bool[](n);
        availableUnderCeilings = new uint256[](n);
        utils = new uint256[](n);

        for (uint256 i = 0; i < n; i++) {
            address mAddr = deployedMarkets[i];
            markets[i] = mAddr;
            MatrixMarketUpgradeable m = MatrixMarketUpgradeable(mAddr);
            isolationModes[i] = m.isolationMode();
            availableUnderCeilings[i] = m.availableUnderDebtCeiling();
            utils[i] = m.getUtilization();
        }
    }

    /// @notice Count of markets currently in isolation mode for protocol risk summary.
    function getIsolationMarketCount() external view returns (uint256 count) {
        uint256 n = deployedMarkets.length;
        for (uint256 i = 0; i < n; i++) {
            if (MatrixMarketUpgradeable(deployedMarkets[i]).isolationMode()) {
                count++;
            }
        }
    }
}
