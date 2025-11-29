// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./IERC20.sol";
import "./StakingToken.sol";
import "./RewardToken.sol";


contract StakingContract {
    IERC20 public stakingToken;
    RewardToken public rewardToken;

    uint256 public rewardRate;
    
    uint256 public minStakingPeriod;

    struct StakeInfo {
        uint256 amount;
        uint256 stakedAt;
        uint256 lastRewardClaimedAt;
        uint256 rewardDebt;
    }

    mapping(address => StakeInfo) public stakes;
    uint256 public totalStaked;
    uint256 public totalRewardsDistributed;

    event Staked(address indexed user, uint256 amount, uint256 timestamp);
    event Unstaked(address indexed user, uint256 amount, uint256 timestamp);
    event RewardClaimed(address indexed user, uint256 amount, uint256 timestamp);
    event RewardRateUpdated(uint256 newRate, uint256 timestamp);

    constructor(
        address _stakingToken,
        address _rewardToken,
        uint256 _rewardRate,
        uint256 _minStakingPeriod
    ) {
        require(_stakingToken != address(0), "Invalid staking token address");
        require(_rewardToken != address(0), "Invalid reward token address");
        require(_rewardRate > 0, "Reward rate must be greater than 0");
        
        stakingToken = IERC20(_stakingToken);
        rewardToken = RewardToken(_rewardToken);
        rewardRate = _rewardRate;
        minStakingPeriod = _minStakingPeriod;
    }

    function stake(uint256 amount) external {
        require(amount > 0, "Amount must be greater than 0");
        require(stakingToken.transferFrom(msg.sender, address(this), amount),"Transfer failed");

        StakeInfo storage userStake = stakes[msg.sender];
        
        if (userStake.amount > 0) {
            _claimRewards(msg.sender);
        }

        if (userStake.amount == 0) {
            userStake.stakedAt = block.timestamp;
            userStake.lastRewardClaimedAt = block.timestamp;
        }
        
        userStake.amount += amount;
        totalStaked += amount;

        emit Staked(msg.sender, amount, block.timestamp);
    }

    function unstake(uint256 amount) external {
        StakeInfo storage userStake = stakes[msg.sender];
        require(userStake.amount >= amount, "Insufficient staked amount");
        require(amount > 0, "Amount must be greater than 0");
        require(block.timestamp >= userStake.stakedAt + minStakingPeriod, "Minimum staking period not met");

        _claimRewards(msg.sender);

        userStake.amount -= amount;
        totalStaked -= amount;

        if (userStake.amount == 0) {
            userStake.stakedAt = 0;
            userStake.lastRewardClaimedAt = 0;
            userStake.rewardDebt = 0;
        }

        require(stakingToken.transfer(msg.sender, amount), "Transfer failed");

        emit Unstaked(msg.sender, amount, block.timestamp);
    }

    function claimRewards() external {
        require(stakes[msg.sender].amount > 0, "No staked tokens");
        _claimRewards(msg.sender);
    }

    function _claimRewards(address user) internal {
        StakeInfo storage userStake = stakes[user];
        uint256 pendingRewards = calculatePendingRewards(user);

        if (pendingRewards > 0) {
            userStake.lastRewardClaimedAt = block.timestamp;
            userStake.rewardDebt += pendingRewards;

            rewardToken.mint(user, pendingRewards);
            totalRewardsDistributed += pendingRewards;

            emit RewardClaimed(user, pendingRewards, block.timestamp);
        }
    }

    function calculatePendingRewards(address user) public view returns (uint256) {
        StakeInfo memory userStake = stakes[user];
        
        if (userStake.amount == 0) {
            return 0;
        }

        uint256 timeElapsed = block.timestamp - userStake.lastRewardClaimedAt;
        
        uint256 rewards = (userStake.amount * rewardRate * timeElapsed) / 1e18;
        
        return rewards;
    }

    function getTotalPendingRewards(address user) external view returns (uint256) {
        return calculatePendingRewards(user);
    }

    function getUserStakeInfo(address user) external view returns (
        uint256 amount,
        uint256 stakedAt,
        uint256 lastRewardClaimedAt,
        uint256 pendingRewards
    ) {
        StakeInfo memory userStake = stakes[user];
        return (
            userStake.amount,
            userStake.stakedAt,
            userStake.lastRewardClaimedAt,
            calculatePendingRewards(user)
        );
    }

    function updateRewardRate(uint256 _newRewardRate) external {
        require(_newRewardRate > 0, "Reward rate must be greater than 0");
        rewardRate = _newRewardRate;
        emit RewardRateUpdated(_newRewardRate, block.timestamp);
    }

    function getContractStats() external view returns (
        uint256 _totalStaked,
        uint256 _totalRewardsDistributed,
        uint256 _rewardRate,
        uint256 _minStakingPeriod
    ) {
        return (totalStaked, totalRewardsDistributed, rewardRate, minStakingPeriod);
    }
}

