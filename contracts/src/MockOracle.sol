// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract MockOracle {
    uint256 private _price;
    constructor(uint256 p) { _price = p; }
    function setPrice(uint256 p) external { _price = p; }
    function price() external view returns (uint256) { return _price; }
}
