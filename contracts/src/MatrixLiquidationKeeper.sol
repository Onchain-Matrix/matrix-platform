// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

interface IMatrixMarket {
    function healthFactor(address user) external view returns (uint256);
    function liquidate(address borrower, uint256 repayAssets) external;
    function userBorrowAssets(address user) external view returns (uint256);
    function getCloseFactor(address user) external view returns (uint256);
}

/**
 * @title MatrixLiquidationKeeper
 * @notice Chainlink Automation compatible contract that monitors a list of borrowers
 * and liquidates unhealthy positions (HF < 1).
 *
 * Register as a custom-logic upkeep. checkUpkeep scans the monitored list and returns
 * the first unhealthy borrower + suggested repay amount based on on-chain close factor.
 * performUpkeep executes the liquidation.
 *
 * Note: The caller of liquidate (this contract) must have approved the market to spend the loan token,
 * or the liquidation will fail. Fund this contract or use a flashloan pattern in production.
 */
contract MatrixLiquidationKeeper is Ownable {
    address public market;
    address[] public monitoredBorrowers;

    event BorrowerAdded(address indexed borrower);
    event BorrowerRemoved(address indexed borrower);
    event LiquidationExecuted(address indexed borrower, uint256 repaid);

    constructor(address _market, address _owner) Ownable(_owner) {
        market = _market;
    }

    function addBorrower(address borrower) external onlyOwner {
        monitoredBorrowers.push(borrower);
        emit BorrowerAdded(borrower);
    }

    function removeBorrower(uint256 index) external onlyOwner {
        require(index < monitoredBorrowers.length, "invalid index");
        address removed = monitoredBorrowers[index];
        monitoredBorrowers[index] = monitoredBorrowers[monitoredBorrowers.length - 1];
        monitoredBorrowers.pop();
        emit BorrowerRemoved(removed);
    }

    function getMonitoredCount() external view returns (uint256) {
        return monitoredBorrowers.length;
    }

    /// @notice Chainlink Automation checkUpkeep.
    /// Scans monitored borrowers and returns the first one with HF < 1.
    /// Uses on-chain getCloseFactor for the suggested repay amount.
    function checkUpkeep(bytes calldata /* checkData */)
        external
        view
        returns (bool upkeepNeeded, bytes memory performData)
    {
        for (uint256 i = 0; i < monitoredBorrowers.length; i++) {
            address borrower = monitoredBorrowers[i];
            uint256 hf = IMatrixMarket(market).healthFactor(borrower);
            if (hf < 1e18) {
                uint256 debt = IMatrixMarket(market).userBorrowAssets(borrower);
                uint256 closeFactor = IMatrixMarket(market).getCloseFactor(borrower);
                uint256 toRepay = (debt * closeFactor) / 1e18;
                if (toRepay > 0) {
                    upkeepNeeded = true;
                    performData = abi.encode(borrower, toRepay);
                    return (true, performData);
                }
            }
        }
        return (false, "");
    }

    /// @notice Chainlink Automation performUpkeep.
    /// Decodes borrower + repay amount and calls liquidate.
    function performUpkeep(bytes calldata performData) external {
        (address borrower, uint256 toRepay) = abi.decode(performData, (address, uint256));
        uint256 hf = IMatrixMarket(market).healthFactor(borrower);
        require(hf < 1e18, "still healthy");
        IMatrixMarket(market).liquidate(borrower, toRepay);
        emit LiquidationExecuted(borrower, toRepay);
    }

    function setMarket(address _market) external onlyOwner {
        market = _market;
    }
}
