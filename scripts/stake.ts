import { ethers } from "hardhat";

async function main() {
  const stakingContractAddress = process.env.STAKING_CONTRACT || "";
  const amount = process.env.AMOUNT || ethers.parseEther("1000").toString();

  if (!stakingContractAddress) {
    console.error("Please provide STAKING_CONTRACT address");
    console.error("Usage: STAKING_CONTRACT=<address> AMOUNT=<amount> npx hardhat run scripts/stake.ts");
    process.exit(1);
  }

  const [signer] = await ethers.getSigners();
  console.log("Staking with account:", signer.address);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(signer.address)), "ETH");

  const StakingContract = await ethers.getContractFactory("StakingContract");
  const stakingContract = StakingContract.attach(stakingContractAddress);

  const stakingTokenAddress = await stakingContract.stakingToken();
  const StakingToken = await ethers.getContractFactory("StakingToken");
  const stakingToken = StakingToken.attach(stakingTokenAddress);

  const stakeAmount = BigInt(amount);
  console.log("Staking amount:", ethers.formatEther(stakeAmount), "tokens");

  const balance = await stakingToken.balanceOf(signer.address);
  if (balance < stakeAmount) {
    console.error("Insufficient balance. You have:", ethers.formatEther(balance));
    process.exit(1);
  }

  const allowance = await stakingToken.allowance(signer.address, stakingContractAddress);
  if (allowance < stakeAmount) {
    console.log("Approving tokens...");
    const approveTx = await stakingToken.approve(stakingContractAddress, stakeAmount);
    await approveTx.wait();
    console.log("Approval confirmed!");
  }

  console.log("Staking tokens...");
  const stakeTx = await stakingContract.stake(stakeAmount);
  console.log("Transaction hash:", stakeTx.hash);
  
  const receipt = await stakeTx.wait();
  console.log("Stake confirmed in block:", receipt?.blockNumber);

  const stakeInfo = await stakingContract.getUserStakeInfo(signer.address);
  console.log("\nStake Info:");
  console.log("  Staked Amount:", ethers.formatEther(stakeInfo.amount), "tokens");
  console.log("  Staked At:", new Date(Number(stakeInfo.stakedAt) * 1000).toLocaleString());
  console.log("  Last Reward Claimed At:", new Date(Number(stakeInfo.lastRewardClaimedAt) * 1000).toLocaleString());
  console.log("  Pending Rewards:", ethers.formatEther(stakeInfo.pendingRewards), "tokens");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

