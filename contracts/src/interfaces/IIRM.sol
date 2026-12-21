// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IIRM {
    function borrowRate(uint256 utilization) external view returns (uint256);
}
