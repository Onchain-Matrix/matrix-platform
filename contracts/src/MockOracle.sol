// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract MockOracle {
    uint256 public price;
    constructor(uint256 _p) { price = _p; }
    function setPrice(uint256 _p) external { price = _p; }
    function price() external view returns (uint256) { return price; }
}
