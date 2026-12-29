// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title FlashLoanReceiver
 * @notice Simple flash loan receiver for testing MatrixMarket flash loans.
 * Implements the expected onFlashLoan callback, repays amount + premium automatically.
 * Deploy once on Sepolia and use its address in the frontend flash loan UI.
 * Assumes the receiver has sufficient loanToken approved to the market (or the market pulls after callback).
 * For pure testing, fund the receiver with extra tokens if needed, or use a self-repaying pattern.
 */
contract FlashLoanReceiver {
    using SafeERC20 for IERC20;

    address public immutable market;
    address public immutable loanToken;

    constructor(address _market, address _loanToken) {
        market = _market;
        loanToken = _loanToken;
    }

    function onFlashLoan(
        address initiator,
        uint256 amount,
        uint256 premium,
        bytes calldata params
    ) external returns (bytes32) {
        require(msg.sender == market, "only market");
        // In a real use case, do arbitrage, liquidation, etc. with the borrowed amount here.
        // For testing: just approve the repayment.
        uint256 repay = amount + premium;
        IERC20(loanToken).approve(market, repay);
        // Optional: emit or handle params if needed
        return keccak256("ERC3156FlashBorrower.onFlashLoan");
    }

    // Helper to fund the receiver for premium repayment if the loan is not profitable
    function fund(uint256 amount) external {
        IERC20(loanToken).safeTransferFrom(msg.sender, address(this), amount);
    }
}
