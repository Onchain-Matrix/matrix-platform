// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./interfaces/AggregatorV3Interface.sol";

/**
 * @title DualOracle
 * @notice Uses Chainlink as primary and a secondary feed (Pyth/Redstone style) as fallback.
 * Rejects if both are valid but diverge beyond maxDeviationBps.
 */
contract DualOracle {
    AggregatorV3Interface public immutable primary;
    AggregatorV3Interface public immutable secondary;
    uint256 public immutable maxDeviationBps;

    constructor(address _primary, address _secondary, uint256 _maxDeviationBps) {
        primary = AggregatorV3Interface(_primary);
        secondary = AggregatorV3Interface(_secondary);
        maxDeviationBps = _maxDeviationBps;
    }

    function price() external view returns (uint256) {
        (bool ok1, uint256 p1) = _tryFeed(primary);
        (bool ok2, uint256 p2) = _tryFeed(secondary);

        if (ok1 && ok2) {
            uint256 diff = p1 > p2 ? p1 - p2 : p2 - p1;
            require(diff * 10000 / p1 <= maxDeviationBps, "feeds diverge");
            return p1;
        }
        if (ok1) return p1;
        if (ok2) return p2;
        revert("no valid feed");
    }

    function _tryFeed(AggregatorV3Interface feed) internal view returns (bool, uint256) {
        try feed.latestRoundData() returns (uint80, int256 answer, uint256, uint256 updatedAt, uint80) {
            if (answer <= 0 || block.timestamp - updatedAt > 1 hours) return (false, 0);
            uint8 dec = feed.decimals();
            uint256 p = uint256(answer);
            if (dec < 18) p *= 10 ** (18 - dec);
            else if (dec > 18) p /= 10 ** (dec - 18);
            return (true, p);
        } catch {
            return (false, 0);
        }
    }
}
