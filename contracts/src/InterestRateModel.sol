// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./interfaces/IIRM.sol";

/**
 * @title InterestRateModel
 * @notice Two-slope interest rate model with an optimal utilization kink.
 * Rates are per-second for continuous accrual.
 */
contract InterestRateModel is IIRM {
    uint256 public immutable optimalUtilization;
    uint256 public immutable baseRatePerSecond;
    uint256 public immutable slope1PerSecond;
    uint256 public immutable slope2PerSecond;

    constructor(uint256 _opt, uint256 _base, uint256 _s1, uint256 _s2) {
        require(_opt > 0 && _opt < 1e18, "bad optimal");
        optimalUtilization = _opt;
        baseRatePerSecond = _base;
        slope1PerSecond = _s1;
        slope2PerSecond = _s2;
    }

    /// @notice Default constructor for tests that omit parameters (conservative curve)
    constructor() {
        optimalUtilization = 0.8e18;
        baseRatePerSecond = 0;
        slope1PerSecond = 0.04e18 / 365 days;
        slope2PerSecond = 0.6e18 / 365 days;
    }

    function borrowRate(uint256 utilization) public view returns (uint256) {
        if (utilization <= optimalUtilization) {
            return baseRatePerSecond + (utilization * slope1PerSecond) / optimalUtilization;
        }
        uint256 excess = utilization - optimalUtilization;
        return baseRatePerSecond + slope1PerSecond + (excess * slope2PerSecond) / (1e18 - optimalUtilization);
    }

    function supplyRate(uint256 utilization) external view returns (uint256) {
        uint256 br = borrowRate(utilization);
        uint256 reserveFactor = 0.1e18;
        return (br * utilization * (1e18 - reserveFactor)) / 1e36;
    }
}
