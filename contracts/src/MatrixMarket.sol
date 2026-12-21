// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
}

interface IOracle {
    function price() external view returns (uint256);
}

interface IIRM {
    function borrowRate(uint256 utilization) external view returns (uint256);
}

contract MatrixMarket {
    IERC20 public immutable loanToken;
    IERC20 public immutable collateralToken;
    IOracle public immutable oracle;
    IIRM public immutable irm;
    uint256 public immutable lltv;

    uint256 public totalSupplyAssets;
    uint256 public totalBorrowAssets;
    uint256 public totalSupplyShares;
    uint256 public totalBorrowShares;
    uint256 public lastAccrual = block.timestamp;

    mapping(address => uint256) public supplyShares;
    mapping(address => uint256) public borrowShares;
    mapping(address => uint256) public collateralBalance;

    event Supply(address indexed user, uint256 assets, uint256 shares);
    event Withdraw(address indexed user, uint256 assets, uint256 shares);
    event Borrow(address indexed user, uint256 assets, uint256 shares);
    event Repay(address indexed user, uint256 assets, uint256 shares);
    event SupplyCollateral(address indexed user, uint256 amount);
    event WithdrawCollateral(address indexed user, uint256 amount);
    event Liquidate(address indexed liquidator, address indexed borrower, uint256 repaidAssets, uint256 seizedCollateral);

    constructor(address _loan, address _collateral, address _oracle, address _irm, uint256 _lltv) {
        loanToken = IERC20(_loan);
        collateralToken = IERC20(_collateral);
        oracle = IOracle(_oracle);
        irm = IIRM(_irm);
        lltv = _lltv;
    }

    function accrueInterest() public {
        uint256 elapsed = block.timestamp - lastAccrual;
        if (elapsed == 0 || totalBorrowAssets == 0) {
            lastAccrual = block.timestamp;
            return;
        }
        uint256 util = totalSupplyAssets == 0 ? 0 : (totalBorrowAssets * 1e18) / totalSupplyAssets;
        uint256 rate = irm.borrowRate(util);
        uint256 interest = (totalBorrowAssets * rate * elapsed) / 1e18;
        totalBorrowAssets += interest;
        totalSupplyAssets += interest;
        lastAccrual = block.timestamp;
    }

    function supply(uint256 assets) external {
        accrueInterest();
        require(assets > 0, "zero assets");
        uint256 shares = totalSupplyShares == 0 ? assets : (assets * totalSupplyShares) / totalSupplyAssets;
        supplyShares[msg.sender] += shares;
        totalSupplyShares += shares;
        totalSupplyAssets += assets;
        require(loanToken.transferFrom(msg.sender, address(this), assets), "transfer failed");
        emit Supply(msg.sender, assets, shares);
    }

    function withdraw(uint256 assets) external {
        accrueInterest();
        uint256 shares = (assets * totalSupplyShares) / totalSupplyAssets;
        require(supplyShares[msg.sender] >= shares, "insufficient shares");
        supplyShares[msg.sender] -= shares;
        totalSupplyShares -= shares;
        totalSupplyAssets -= assets;
        require(loanToken.transfer(msg.sender, assets), "transfer failed");
        emit Withdraw(msg.sender, assets, shares);
    }

    function supplyCollateral(uint256 amount) external {
        require(amount > 0, "zero");
        collateralBalance[msg.sender] += amount;
        require(collateralToken.transferFrom(msg.sender, address(this), amount), "transfer failed");
        emit SupplyCollateral(msg.sender, amount);
    }

    function withdrawCollateral(uint256 amount) external {
        require(collateralBalance[msg.sender] >= amount, "insufficient collateral");
        collateralBalance[msg.sender] -= amount;
        require(collateralToken.transfer(msg.sender, amount), "transfer failed");
        emit WithdrawCollateral(msg.sender, amount);
    }

    function borrow(uint256 assets) external {
        accrueInterest();
        require(assets > 0 && assets <= totalSupplyAssets - totalBorrowAssets, "insufficient liquidity");
        uint256 price = oracle.price();
        uint256 collatValue = (collateralBalance[msg.sender] * price) / 1e18;
        uint256 maxBorrow = (collatValue * lltv) / 1e18;
        uint256 currentDebt = totalBorrowShares == 0 ? 0 : (borrowShares[msg.sender] * totalBorrowAssets) / totalBorrowShares;
        require(currentDebt + assets <= maxBorrow, "exceeds max borrow");

        uint256 shares = totalBorrowShares == 0 ? assets : (assets * totalBorrowShares) / totalBorrowAssets;
        borrowShares[msg.sender] += shares;
        totalBorrowShares += shares;
        totalBorrowAssets += assets;
        require(loanToken.transfer(msg.sender, assets), "transfer failed");
        emit Borrow(msg.sender, assets, shares);
    }

    function repay(uint256 assets) external {
        accrueInterest();
        uint256 shares = (assets * totalBorrowShares) / totalBorrowAssets;
        require(borrowShares[msg.sender] >= shares, "over-repay");
        borrowShares[msg.sender] -= shares;
        totalBorrowShares -= shares;
        totalBorrowAssets -= assets;
        require(loanToken.transferFrom(msg.sender, address(this), assets), "transfer failed");
        emit Repay(msg.sender, assets, shares);
    }

    function liquidate(address borrower, uint256 repayAssets) external {
        accrueInterest();
        uint256 price = oracle.price();
        uint256 debt = (borrowShares[borrower] * totalBorrowAssets) / totalBorrowShares;
        uint256 collatValue = (collateralBalance[borrower] * price) / 1e18;
        require(debt > (collatValue * lltv) / 1e18, "position healthy");

        uint256 seized = (repayAssets * 1e18 * 105) / (price * 100); // 5% bonus
        require(seized <= collateralBalance[borrower], "not enough collateral");

        uint256 shares = (repayAssets * totalBorrowShares) / totalBorrowAssets;
        borrowShares[borrower] -= shares;
        totalBorrowShares -= shares;
        totalBorrowAssets -= repayAssets;
        collateralBalance[borrower] -= seized;

        require(loanToken.transferFrom(msg.sender, address(this), repayAssets), "repay failed");
        require(collateralToken.transfer(msg.sender, seized), "seize failed");
        emit Liquidate(msg.sender, borrower, repayAssets, seized);
    }

    function getUtilization() external view returns (uint256) {
        return totalSupplyAssets == 0 ? 0 : (totalBorrowAssets * 1e18) / totalSupplyAssets;
    }

    function userSupplyAssets(address user) external view returns (uint256) {
        return totalSupplyShares == 0 ? 0 : (supplyShares[user] * totalSupplyAssets) / totalSupplyShares;
    }

    function userBorrowAssets(address user) external view returns (uint256) {
        return totalBorrowShares == 0 ? 0 : (borrowShares[user] * totalBorrowAssets) / totalBorrowShares;
    }
}
