import { ethers } from "hardhat";

async function main() {
  const stakingContractAddress = process.env.STAKING_CONTRACT || "";
  const amount = process.env.AMOUNT || "";

  if (!stakingContractAddress) {
    console.error("Please provide STAKING_CONTRACT address");
    console.error("Usage: STAKING_CONTRACT=<address> AMOUNT=<amount> npx hardhat run scripts/unstake.ts");
    process.exit(1);
  }

  if (!amount) {
    console.error("Please provide AMOUNT to unstake");
    console.error("Usage: STAKING_CONTRACT=<address> AMOUNT=<amount> npx hardhat run scripts/unstake.ts");
    process.exit(1);
  }

  const [signer] = await ethers.getSigners();
  console.log("Unstaking with account:", signer.address);

  const StakingContract = await ethers.getContractFactory("StakingContract");
  const stakingContract = StakingContract.attach(stakingContractAddress);

  const unstakeAmount = BigInt(amount);
  console.log("Unstaking amount:", ethers.formatEther(unstakeAmount), "tokens");

  const stakeInfo = await stakingContract.getUserStakeInfo(signer.address);
  if (stakeInfo.amount < unstakeAmount) {
    console.error("Insufficient staked amount. You have staked:", ethers.formatEther(stakeInfo.amount));
    process.exit(1);
  }

  const minStakingPeriod = await stakingContract.minStakingPeriod();
  const currentTime = BigInt(Math.floor(Date.now() / 1000));
  const timeSinceStake = currentTime - stakeInfo.stakedAt;

  if (timeSinceStake < minStakingPeriod) {
    const remainingTime = minStakingPeriod - timeSinceStake;
    console.error("Minimum staking period not met.");
    console.error("Remaining time:", Number(remainingTime), "seconds");
    console.error("Remaining time:", Number(remainingTime) / 86400, "days");
    process.exit(1);
  }

  console.log("Unstaking tokens...");
  const unstakeTx = await stakingContract.unstake(unstakeAmount);
  console.log("Transaction hash:", unstakeTx.hash);
  
  const receipt = await unstakeTx.wait();
  console.log("Unstake confirmed in block:", receipt?.blockNumber);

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

