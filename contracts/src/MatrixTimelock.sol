// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MatrixTimelock
 * @notice Minimal timelock stub for governance of MatrixMarket parameters.
 * Queues parameter changes (reserve factor, caps, e-mode, debt ceiling) with a delay.
 * For mainnet readiness. Not a full OZ TimelockController; intended as a starting point.
 * Owner (or future DAO) proposes; after delay, anyone can execute.
 */
contract MatrixTimelock is Ownable {
    uint256 public constant MIN_DELAY = 1 hours; // for testing; increase on mainnet
    uint256 public delay = 2 days;

    struct Proposal {
        address target;
        bytes data;
        uint256 eta;
        bool executed;
    }

    mapping(bytes32 => Proposal) public proposals;

    event ProposalQueued(bytes32 indexed id, address target, uint256 eta);
    event ProposalExecuted(bytes32 indexed id);

    constructor(address _owner) Ownable(_owner) {}

    function setDelay(uint256 _delay) external onlyOwner {
        require(_delay >= MIN_DELAY, "delay too short");
        delay = _delay;
    }

    function queue(address target, bytes calldata data) external onlyOwner returns (bytes32 id) {
        id = keccak256(abi.encode(target, data, block.timestamp));
        require(proposals[id].eta == 0, "already queued");
        uint256 eta = block.timestamp + delay;
        proposals[id] = Proposal(target, data, eta, false);
        emit ProposalQueued(id, target, eta);
    }

    function execute(bytes32 id) external {
        Proposal storage p = proposals[id];
        require(p.eta > 0 && !p.executed, "invalid");
        require(block.timestamp >= p.eta, "too early");
        p.executed = true;
        (bool success, ) = p.target.call(p.data);
        require(success, "execution failed");
        emit ProposalExecuted(id);
    }
}
