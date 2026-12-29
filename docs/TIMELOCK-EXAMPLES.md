# MatrixTimelock Integration Examples

Minimal governance stub for delaying parameter changes on MatrixMarket.

## Deploy
```bash
forge create contracts/src/MatrixTimelock.sol:MatrixTimelock --constructor-args $OWNER --rpc-url $RPC --private-key $KEY
```

## Transfer ownership of a market to the timelock
```bash
cast send $MARKET "transferOwnership(address)" $TIMELOCK --private-key $CURRENT_OWNER
```

## Queue a parameter change (e.g. setEMode)
```bash
DATA=$(cast calldata "setEMode(uint256)" 900000000000000000)  # 0.90e18
ID=$(cast call $TIMELOCK "queue(address,bytes)(bytes32)" $MARKET $DATA)
cast send $TIMELOCK "queue(address,bytes)" $MARKET $DATA --private-key $OWNER
```

## Execute after delay
```bash
cast send $TIMELOCK "execute(bytes32)" $ID
```

Supported targets: setReserveFactor, setCaps, setDebtCeiling, setEMode, setLiquidationIncentive, setPaused.

For mainnet, increase delay and consider a full TimelockController or DAO.
