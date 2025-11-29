# ERC20 Staking & Reward System

A complete ERC20 staking system that allows users to stake tokens and earn rewards over time. Built with Solidity, Hardhat, and TypeScript.

## Features

- **Two ERC20 Tokens**: Separate tokens for staking and rewards
- **Time-based Rewards**: Earn rewards proportional to staked amount and time
- **Minimum Staking Period**: Configurable lock period before unstaking
- **Automatic Reward Claiming**: Rewards are automatically claimed when staking more tokens or unstaking
- **Multiple Users Support**: Each user's stake is tracked independently
- **Comprehensive Tests**: Full test coverage with Hardhat
- **Interaction Scripts**: Easy-to-use scripts for staking, unstaking, and claiming rewards

## Contracts

### 1. IERC20 Interface
Standard ERC20 interface for contract-to-contract interactions.

### 2. StakingToken
ERC20 token used for staking. Users deposit this token to earn rewards.

### 3. RewardToken
ERC20 token distributed as rewards. Only the staking contract can mint new reward tokens.

### 4. StakingContract
Main staking contract that handles:
- Staking tokens
- Unstaking tokens (after minimum period)
- Calculating and claiming rewards
- Time-based reward distribution

## Reward Calculation

Rewards are calculated using the formula:
```
Rewards = (StakedAmount × RewardRate × TimeElapsed) / 1e18
```

Where:
- `StakedAmount`: Amount of tokens staked
- `RewardRate`: Reward tokens per second per 1 staked token (in wei)
- `TimeElapsed`: Time since last reward claim (in seconds)

Example: If you stake 1000 tokens with a reward rate of 0.001 tokens/second, you earn 1 reward token per second.

## Installation

```bash
npm install
```

## Testing

Run all tests:
```bash
npx hardhat test
```

Run specific test file:
```bash
npx hardhat test test/StakingSystem.ts
```

Run tests with gas reporting:
```bash
REPORT_GAS=true npx hardhat test
```

## Deployment

Deploy the staking system using Hardhat Ignition:

```bash
npx hardhat ignition deploy ./ignition/modules/StakingSystem.ts --network <network>
```

You can customize deployment parameters:
```bash
npx hardhat ignition deploy ./ignition/modules/StakingSystem.ts \
  --parameters '{"StakingSystemModule":{"stakingTokenName":"My Staking Token","stakingTokenSymbol":"MST","rewardTokenName":"My Reward Token","rewardTokenSymbol":"MRT","rewardRate":"1000000000000000","minStakingPeriod":"604800"}}' \
  --network <network>
```

### Deployment Parameters

- `stakingTokenName`: Name of the staking token (default: "Staking Token")
- `stakingTokenSymbol`: Symbol of the staking token (default: "STK")
- `rewardTokenName`: Name of the reward token (default: "Reward Token")
- `rewardTokenSymbol`: Symbol of the reward token (default: "RWD")
- `rewardRate`: Reward rate in wei (default: 1000000000000000 = 0.001 tokens/second per 1 staked token)
- `minStakingPeriod`: Minimum staking period in seconds (default: 604800 = 7 days)

## Usage Scripts

### Mint Tokens

Mint staking or reward tokens:

```bash
TOKEN_ADDRESS=<token_address> AMOUNT=<amount_in_wei> [RECIPIENT=<address>] npx hardhat run scripts/mintTokens.ts
```

Example:
```bash
TOKEN_ADDRESS=0x123... AMOUNT=1000000000000000000000 npx hardhat run scripts/mintTokens.ts
```

### Stake Tokens

Stake tokens in the staking contract:

```bash
STAKING_CONTRACT=<address> AMOUNT=<amount_in_wei> npx hardhat run scripts/stake.ts
```

Example:
```bash
STAKING_CONTRACT=0x456... AMOUNT=1000000000000000000000 npx hardhat run scripts/stake.ts
```

### Unstake Tokens

Unstake tokens (after minimum staking period):

```bash
STAKING_CONTRACT=<address> AMOUNT=<amount_in_wei> npx hardhat run scripts/unstake.ts
```

Example:
```bash
STAKING_CONTRACT=0x456... AMOUNT=500000000000000000000 npx hardhat run scripts/unstake.ts
```

### Claim Rewards

Claim accumulated rewards:

```bash
STAKING_CONTRACT=<address> npx hardhat run scripts/claimRewards.ts
```

Example:
```bash
STAKING_CONTRACT=0x456... npx hardhat run scripts/claimRewards.ts
```

### Get Stake Info

View stake information and statistics:

```bash
STAKING_CONTRACT=<address> [USER_ADDRESS=<address>] npx hardhat run scripts/getStakeInfo.ts
```

Example:
```bash
STAKING_CONTRACT=0x456... npx hardhat run scripts/getStakeInfo.ts
```

## Contract Functions

### StakingContract

#### Public Functions

- `stake(uint256 amount)`: Stake tokens
- `unstake(uint256 amount)`: Unstake tokens (after minimum period)
- `claimRewards()`: Claim accumulated rewards
- `calculatePendingRewards(address user)`: Calculate pending rewards for a user
- `getUserStakeInfo(address user)`: Get user's stake information
- `getContractStats()`: Get contract statistics
- `updateRewardRate(uint256 newRewardRate)`: Update reward rate

#### View Functions

- `stakingToken()`: Get staking token address
- `rewardToken()`: Get reward token address
- `rewardRate()`: Get current reward rate
- `minStakingPeriod()`: Get minimum staking period
- `totalStaked()`: Get total staked amount
- `totalRewardsDistributed()`: Get total rewards distributed

## Events

- `Staked(address indexed user, uint256 amount, uint256 timestamp)`: Emitted when tokens are staked
- `Unstaked(address indexed user, uint256 amount, uint256 timestamp)`: Emitted when tokens are unstaked
- `RewardClaimed(address indexed user, uint256 amount, uint256 timestamp)`: Emitted when rewards are claimed
- `RewardRateUpdated(uint256 newRate, uint256 timestamp)`: Emitted when reward rate is updated

## Security Considerations

1. **Access Control**: The reward token's `mint` function is restricted to the staking contract only
2. **Minimum Staking Period**: Prevents immediate unstaking to ensure commitment
3. **Reward Calculation**: Uses time-based calculation to prevent manipulation
4. **Safe Math**: Uses Solidity 0.8.28's built-in overflow protection

## Project Structure

```
ERC20-Staking/
├── contracts/
│   ├── IERC20.sol              # ERC20 interface
│   ├── StakingToken.sol        # Staking token contract
│   ├── RewardToken.sol         # Reward token contract
│   └── StakingContract.sol     # Main staking contract
├── test/
│   └── StakingSystem.ts        # Comprehensive test suite
├── scripts/
│   ├── stake.ts                # Stake tokens script
│   ├── unstake.ts              # Unstake tokens script
│   ├── claimRewards.ts         # Claim rewards script
│   ├── getStakeInfo.ts         # Get stake info script
│   └── mintTokens.ts           # Mint tokens script
├── ignition/
│   └── modules/
│       └── StakingSystem.ts    # Deployment module
└── hardhat.config.ts           # Hardhat configuration
```

## License

This project is licensed under the MIT License.
