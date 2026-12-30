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
 */
contract MatrixFactory {
    address public immutable implementation;
    address public owner;

    address[] public deployedMarkets;
    mapping(address => bool) public isMarket;

    event MarketDeployed(address indexed market, address loanToken, address collateralToken, uint256 lltv);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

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

    /// @notice Convenience for frontend discovery: returns token symbols for a market.
    function getMarketSymbols(address market) external view returns (string memory loanSymbol, string memory collSymbol) {
        return MatrixMarketUpgradeable(market).getSymbols();
    }
}
