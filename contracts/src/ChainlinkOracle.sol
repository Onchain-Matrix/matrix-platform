// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {AggregatorV3Interface} from "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";

/**
 * @title ChainlinkOracle
 * @notice Adapter that converts a Chainlink price feed into the 18-decimal price format expected by MatrixMarket.
 * price() returns the collateral price in loan token terms scaled to 1e18.
 */
contract ChainlinkOracle {
    AggregatorV3Interface public immutable feed;
    uint8 public immutable feedDecimals;

    constructor(address _feed) {
        feed = AggregatorV3Interface(_feed);
        feedDecimals = feed.decimals();
    }

    /// @notice Returns price scaled to 1e18 (collateral per loan token)
    function price() external view returns (uint256) {
        (, int256 answer, , , ) = feed.latestRoundData();
        require(answer > 0, "invalid price");
        if (feedDecimals <= 18) {
            return uint256(answer) * (10 ** (18 - feedDecimals));
        } else {
            return uint256(answer) / (10 ** (feedDecimals - 18));
        }
    }
}
