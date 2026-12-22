// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AggregatorV3Interface} from "./interfaces/AggregatorV3Interface.sol";

/**
 * @title ChainlinkOracle
 * @notice Adapter that converts a Chainlink price feed into the 18-decimal price format expected by MatrixMarket.
 */
contract ChainlinkOracle {
    AggregatorV3Interface public immutable feed;

    constructor(address _feed) {
        feed = AggregatorV3Interface(_feed);
    }

    function price() external view returns (uint256) {
        (, int256 answer,,,) = feed.latestRoundData();
        require(answer > 0, "invalid price");
        uint8 dec = feed.decimals();
        if (dec < 18) {
            return uint256(answer) * (10 ** (18 - dec));
        }
        return uint256(answer) / (10 ** (dec - 18));
    }
}
