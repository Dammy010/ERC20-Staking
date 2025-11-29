import { ethers } from "hardhat";

async function main() {
  const stakingContractAddress = process.env.STAKING_CONTRACT || "";

  if (!stakingContractAddress) {
    console.error("Please provide STAKING_CONTRACT address");
    console.error("Usage: STAKING_CONTRACT=<address> npx hardhat run scripts/claimRewards.ts");
    process.exit(1);
  }

  const [signer] = await ethers.getSigners();
  console.log("Claiming rewards with account:", signer.address);

  const StakingContract = await ethers.getContractFactory("StakingContract");
  const stakingContract = StakingContract.attach(stakingContractAddress);

  const rewardTokenAddress = await stakingContract.rewardToken();
  const RewardToken = await ethers.getContractFactory("RewardToken");
  const rewardToken = RewardToken.attach(rewardTokenAddress);

  const stakeInfo = await stakingContract.getUserStakeInfo(signer.address);
  if (stakeInfo.amount === 0n) {
    console.error("No staked tokens. Cannot claim rewards.");
    process.exit(1);
  }

  const pendingRewards = await stakingContract.calculatePendingRewards(signer.address);
  console.log("Pending rewards:", ethers.formatEther(pendingRewards), "tokens");

  if (pendingRewards === 0n) {
    console.log("No rewards to claim.");
    process.exit(0);
  }

  const balanceBefore = await rewardToken.balanceOf(signer.address);
  console.log("Reward token balance before:", ethers.formatEther(balanceBefore), "tokens");

  console.log("Claiming rewards...");
  const claimTx = await stakingContract.claimRewards();
  console.log("Transaction hash:", claimTx.hash);
  
  const receipt = await claimTx.wait();
  console.log("Claim confirmed in block:", receipt?.blockNumber);

  const balanceAfter = await rewardToken.balanceOf(signer.address);
  console.log("Reward token balance after:", ethers.formatEther(balanceAfter), "tokens");
  console.log("Rewards claimed:", ethers.formatEther(balanceAfter - balanceBefore), "tokens");

  const updatedStakeInfo = await stakingContract.getUserStakeInfo(signer.address);
  console.log("\nUpdated Stake Info:");
  console.log("  Staked Amount:", ethers.formatEther(updatedStakeInfo.amount), "tokens");
  console.log("  Pending Rewards:", ethers.formatEther(updatedStakeInfo.pendingRewards), "tokens");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

