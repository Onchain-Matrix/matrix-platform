// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MatrixTimelock
 * @notice Minimal timelock stub for governance of MatrixMarket parameters.
 * Queues parameter changes (reserve factor, caps, e-mode, debt ceiling, pause, incentive, reserves withdraw, ownership transfer) with a delay.
 * For mainnet readiness. Not a full OZ TimelockController; intended as a starting point.
 * Owner (or future DAO) proposes; after delay, anyone can execute.
 * Convenience helpers encode common admin calls for easier queuing.
 * Supports cancel before execution. Proposal IDs include a nonce to avoid collisions.
 * Includes status view for frontend queue monitoring.
 */
contract MatrixTimelock is Ownable {
    uint256 public constant MIN_DELAY = 1 hours; // for testing; increase on mainnet
    uint256 public delay = 2 days;
    uint256 public nonce;

    struct Proposal {
        address target;
        bytes data;
        uint256 eta;
        bool executed;
        bool canceled;
    }

    mapping(bytes32 => Proposal) public proposals;

    event ProposalQueued(bytes32 indexed id, address target, uint256 eta);
    event ProposalExecuted(bytes32 indexed id);
    event ProposalCanceled(bytes32 indexed id);

    constructor(address _owner) Ownable(_owner) {}

    function setDelay(uint256 _delay) external onlyOwner {
        require(_delay >= MIN_DELAY, "delay too short");
        delay = _delay;
    }

    function queue(address target, bytes calldata data) external onlyOwner returns (bytes32 id) {
        id = _queue(target, data);
    }

    function _queue(address target, bytes memory data) internal returns (bytes32 id) {
        id = keccak256(abi.encode(target, data, block.timestamp, nonce++));
        require(proposals[id].eta == 0, "already queued");
        uint256 eta = block.timestamp + delay;
        proposals[id] = Proposal(target, data, eta, false, false);
        emit ProposalQueued(id, target, eta);
    }

    // Convenience helpers for common MatrixMarket admin functions
    function queueSetReserveFactor(address market, uint256 rf) external onlyOwner returns (bytes32) {
        bytes memory data = abi.encodeWithSignature("setReserveFactor(uint256)", rf);
        return _queue(market, data);
    }

    function queueSetEMode(address market, uint256 lltv) external onlyOwner returns (bytes32) {
        bytes memory data = abi.encodeWithSignature("setEMode(uint256)", lltv);
        return _queue(market, data);
    }

    function queueSetCaps(address market, uint256 supplyCap, uint256 borrowCap) external onlyOwner returns (bytes32) {
        bytes memory data = abi.encodeWithSignature("setCaps(uint256,uint256)", supplyCap, borrowCap);
        return _queue(market, data);
    }

    function queueSetDebtCeiling(address market, uint256 ceiling) external onlyOwner returns (bytes32) {
        bytes memory data = abi.encodeWithSignature("setDebtCeiling(uint256)", ceiling);
        return _queue(market, data);
    }

    function queueSetIsolationMode(address market, bool enabled) external onlyOwner returns (bytes32) {
        bytes memory data = abi.encodeWithSignature("setIsolationMode(bool)", enabled);
        return _queue(market, data);
    }

    function queueSetEModeCategory(address market, uint8 id, uint256 lltv, string calldata label) external onlyOwner returns (bytes32) {
        bytes memory data = abi.encodeWithSignature("setEModeCategory(uint8,uint256,string)", id, lltv, label);
        return _queue(market, data);
    }

    function queueSetPaused(address market, bool paused) external onlyOwner returns (bytes32) {
        bytes memory data = abi.encodeWithSignature("setPaused(bool)", paused);
        return _queue(market, data);
    }

    function queueSetLiquidationIncentive(address market, uint256 incentive) external onlyOwner returns (bytes32) {
        bytes memory data = abi.encodeWithSignature("setLiquidationIncentive(uint256)", incentive);
        return _queue(market, data);
    }

    function queueWithdrawReserves(address market, address to, uint256 amount) external onlyOwner returns (bytes32) {
        bytes memory data = abi.encodeWithSignature("withdrawReserves(address,uint256)", to, amount);
        return _queue(market, data);
    }

    /// @notice Queue a transfer of market ownership (e.g. to a DAO or new admin)
    function queueTransferOwnership(address market, address newOwner) external onlyOwner returns (bytes32) {
        bytes memory data = abi.encodeWithSignature("transferOwnership(address)", newOwner);
        return _queue(market, data);
    }

    function cancel(bytes32 id) external onlyOwner {
        Proposal storage p = proposals[id];
        require(p.eta > 0 && !p.executed && !p.canceled, "invalid");
        p.canceled = true;
        emit ProposalCanceled(id);
    }

    function execute(bytes32 id) external {
        Proposal storage p = proposals[id];
        require(p.eta > 0 && !p.executed && !p.canceled, "invalid");
        require(block.timestamp >= p.eta, "too early");
        p.executed = true;
        (bool success, ) = p.target.call(p.data);
        require(success, "execution failed");
        emit ProposalExecuted(id);
    }

    /// @notice View helper for frontend: returns status of a proposal.
    function getProposalStatus(bytes32 id) external view returns (
        address target,
        uint256 eta,
        bool executed,
        bool canceled,
        bool ready
    ) {
        Proposal storage p = proposals[id];
        target = p.target;
        eta = p.eta;
        executed = p.executed;
        canceled = p.canceled;
        ready = p.eta > 0 && !p.executed && !p.canceled && block.timestamp >= p.eta;
    }
}
