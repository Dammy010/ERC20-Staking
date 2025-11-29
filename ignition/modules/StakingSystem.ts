
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const StakingSystemModule = buildModule("StakingSystemModule", (m) => {
  const stakingTokenName = m.getParameter("stakingTokenName", "Staking Token");
  const stakingTokenSymbol = m.getParameter("stakingTokenSymbol", "STK");
  const rewardTokenName = m.getParameter("rewardTokenName", "Reward Token");
  const rewardTokenSymbol = m.getParameter("rewardTokenSymbol", "RWD");
  

  const rewardRate = m.getParameter(
    "rewardRate",
    1_000_000_000_000_000n 
  );
  
  const minStakingPeriod = m.getParameter("minStakingPeriod", 7 * 24 * 60 * 60);

  const stakingToken = m.contract("StakingToken", [
    stakingTokenName,
    stakingTokenSymbol,
    18,
  ]);

  const rewardToken = m.contract("RewardToken", [
    rewardTokenName,
    rewardTokenSymbol,
    18,
  ]);

  const stakingContract = m.contract("StakingContract", [
    stakingToken,
    rewardToken,
    rewardRate,
    minStakingPeriod,
  ]);

  m.call(rewardToken, "setStakingContract", [stakingContract]);

  return { stakingToken, rewardToken, stakingContract };
});

export default StakingSystemModule;

