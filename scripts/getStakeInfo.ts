import { ethers } from "hardhat";

async function main() {
  const stakingContractAddress = process.env.STAKING_CONTRACT || "";
  const userAddress = process.env.USER_ADDRESS || "";

  if (!stakingContractAddress) {
    console.error("Please provide STAKING_CONTRACT address");
    console.error("Usage: STAKING_CONTRACT=<address> [USER_ADDRESS=<address>] npx hardhat run scripts/getStakeInfo.ts");
    process.exit(1);
  }

  const [signer] = await ethers.getSigners();
  const addressToCheck = userAddress || signer.address;

  console.log("Checking stake info for:", addressToCheck);

  const StakingContract = await ethers.getContractFactory("StakingContract");
  const stakingContract = StakingContract.attach(stakingContractAddress);

  const stakingTokenAddress = await stakingContract.stakingToken();
  const rewardTokenAddress = await stakingContract.rewardToken();

  const StakingToken = await ethers.getContractFactory("StakingToken");
  const RewardToken = await ethers.getContractFactory("RewardToken");
  const stakingToken = StakingToken.attach(stakingTokenAddress);
  const rewardToken = RewardToken.attach(rewardTokenAddress);

  const stakeInfo = await stakingContract.getUserStakeInfo(addressToCheck);
  const pendingRewards = await stakingContract.calculatePendingRewards(addressToCheck);

  const stats = await stakingContract.getContractStats();

  const stakingTokenBalance = await stakingToken.balanceOf(addressToCheck);
  const rewardTokenBalance = await rewardToken.balanceOf(addressToCheck);

  console.log("\n=== User Stake Information ===");
  console.log("Staked Amount:", ethers.formatEther(stakeInfo.amount), "tokens");
  console.log("Staked At:", stakeInfo.stakedAt === 0n ? "Not staked" : new Date(Number(stakeInfo.stakedAt) * 1000).toLocaleString());
  console.log("Last Reward Claimed At:", stakeInfo.lastRewardClaimedAt === 0n ? "Never" : new Date(Number(stakeInfo.lastRewardClaimedAt) * 1000).toLocaleString());
  console.log("Pending Rewards:", ethers.formatEther(pendingRewards), "tokens");

  console.log("\n=== Token Balances ===");
  console.log("Staking Token Balance:", ethers.formatEther(stakingTokenBalance), "tokens");
  console.log("Reward Token Balance:", ethers.formatEther(rewardTokenBalance), "tokens");

  console.log("\n=== Contract Statistics ===");
  console.log("Total Staked:", ethers.formatEther(stats._totalStaked), "tokens");
  console.log("Total Rewards Distributed:", ethers.formatEther(stats._totalRewardsDistributed), "tokens");
  console.log("Reward Rate:", ethers.formatEther(stats._rewardRate), "tokens/second per 1 staked token");
  console.log("Min Staking Period:", Number(stats._minStakingPeriod), "seconds");
  console.log("Min Staking Period:", Number(stats._minStakingPeriod) / 86400, "days");

  if (stakeInfo.stakedAt > 0n) {
    const currentTime = BigInt(Math.floor(Date.now() / 1000));
    const timeSinceStake = currentTime - stakeInfo.stakedAt;
    const remainingTime = stats._minStakingPeriod - timeSinceStake;

    if (remainingTime > 0n) {
      console.log("\n=== Unstaking Status ===");
      console.log("Time until unstake allowed:", Number(remainingTime), "seconds");
      console.log("Time until unstake allowed:", Number(remainingTime) / 86400, "days");
      console.log("Unstake allowed at:", new Date(Number(stakeInfo.stakedAt + stats._minStakingPeriod) * 1000).toLocaleString());
    } else {
      console.log("\n=== Unstaking Status ===");
      console.log("✓ Unstaking is allowed");
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

