import { anyValue } from "@nomicfoundation/hardhat-chai-matchers/withArgs";
import { expect } from "chai";
import { time, loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import hre from "hardhat";
import { ethers } from "hardhat";

describe("ERC20 Staking System", function () {
  async function deployStakingSystemFixture() {
    const [owner, user1, user2] = await hre.ethers.getSigners();

    const StakingToken = await hre.ethers.getContractFactory("StakingToken");
    const stakingToken = await StakingToken.deploy("Staking Token", "STK", 18);

    const RewardToken = await hre.ethers.getContractFactory("RewardToken");
    const rewardToken = await RewardToken.deploy("Reward Token", "RWD", 18);

    const rewardRate = ethers.parseEther("0.001"); 
    const minStakingPeriod = 7 * 24 * 60 * 60; 

    const StakingContract = await hre.ethers.getContractFactory("StakingContract");
    const stakingContract = await StakingContract.deploy(
      await stakingToken.getAddress(),
      await rewardToken.getAddress(),
      rewardRate,
      minStakingPeriod
    );

    await rewardToken.setStakingContract(await stakingContract.getAddress());

    const initialSupply = ethers.parseEther("10000");
    await stakingToken.mint(owner.address, initialSupply);
    await stakingToken.mint(user1.address, initialSupply);
    await stakingToken.mint(user2.address, initialSupply);

    return {
      stakingToken,
      rewardToken,
      stakingContract,
      owner,
      user1,
      user2,
      rewardRate,
      minStakingPeriod,
      initialSupply,
    };
  }

  describe("Token Deployment", function () {
    it("Should deploy StakingToken with correct name and symbol", async function () {
      const { stakingToken } = await loadFixture(deployStakingSystemFixture);
      expect(await stakingToken.name()).to.equal("Staking Token");
      expect(await stakingToken.symbol()).to.equal("STK");
      expect(await stakingToken.decimals()).to.equal(18);
    });

    it("Should deploy RewardToken with correct name and symbol", async function () {
      const { rewardToken } = await loadFixture(deployStakingSystemFixture);
      expect(await rewardToken.name()).to.equal("Reward Token");
      expect(await rewardToken.symbol()).to.equal("RWD");
      expect(await rewardToken.decimals()).to.equal(18);
    });

    it("Should mint tokens correctly", async function () {
      const { stakingToken, owner, initialSupply } = await loadFixture(
        deployStakingSystemFixture
      );
      expect(await stakingToken.balanceOf(owner.address)).to.equal(initialSupply);
    });
  });

  describe("Staking Contract Deployment", function () {
    it("Should deploy with correct parameters", async function () {
      const { stakingContract, stakingToken, rewardToken, rewardRate, minStakingPeriod } =
        await loadFixture(deployStakingSystemFixture);

      expect(await stakingContract.stakingToken()).to.equal(await stakingToken.getAddress());
      expect(await stakingContract.rewardToken()).to.equal(await rewardToken.getAddress());
      expect(await stakingContract.rewardRate()).to.equal(rewardRate);
      expect(await stakingContract.minStakingPeriod()).to.equal(minStakingPeriod);
    });

    it("Should revert if staking token address is zero", async function () {
      const { rewardToken, rewardRate, minStakingPeriod } = await loadFixture(
        deployStakingSystemFixture
      );
      const StakingContract = await hre.ethers.getContractFactory("StakingContract");

      await expect(
        StakingContract.deploy(
          ethers.ZeroAddress,
          await rewardToken.getAddress(),
          rewardRate,
          minStakingPeriod
        )
      ).to.be.revertedWith("Invalid staking token address");
    });

    it("Should revert if reward rate is zero", async function () {
      const { stakingToken, rewardToken, minStakingPeriod } = await loadFixture(
        deployStakingSystemFixture
      );
      const StakingContract = await hre.ethers.getContractFactory("StakingContract");

      await expect(
        StakingContract.deploy(
          await stakingToken.getAddress(),
          await rewardToken.getAddress(),
          0,
          minStakingPeriod
        )
      ).to.be.revertedWith("Reward rate must be greater than 0");
    });
  });

  describe("Staking", function () {
    it("Should allow users to stake tokens", async function () {
      const { stakingToken, stakingContract, user1 } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      expect(await stakingToken.balanceOf(user1.address)).to.equal(
        ethers.parseEther("9000")
      );
      expect(await stakingToken.balanceOf(await stakingContract.getAddress())).to.equal(
        stakeAmount
      );
      expect(await stakingContract.totalStaked()).to.equal(stakeAmount);
    });

    it("Should emit Staked event", async function () {
      const { stakingToken, stakingContract, user1 } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);

      await expect(stakingContract.connect(user1).stake(stakeAmount))
        .to.emit(stakingContract, "Staked")
        .withArgs(user1.address, stakeAmount, anyValue);
    });

    it("Should revert if staking amount is zero", async function () {
      const { stakingContract, user1 } = await loadFixture(deployStakingSystemFixture);

      await expect(stakingContract.connect(user1).stake(0)).to.be.revertedWith(
        "Amount must be greater than 0"
      );
    });

    it("Should revert if user doesn't have enough tokens", async function () {
      const { stakingToken, stakingContract, user1 } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount = ethers.parseEther("20000"); // More than user has
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);

      await expect(stakingContract.connect(user1).stake(stakeAmount)).to.be.reverted;
    });

    it("Should allow multiple stakes from same user", async function () {
      const { stakingToken, stakingContract, user1 } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount1 = ethers.parseEther("500");
      const stakeAmount2 = ethers.parseEther("300");

      await stakingToken
        .connect(user1)
        .approve(await stakingContract.getAddress(), stakeAmount1 + stakeAmount2);

      await stakingContract.connect(user1).stake(stakeAmount1);
      await stakingContract.connect(user1).stake(stakeAmount2);

      const stakeInfo = await stakingContract.getUserStakeInfo(user1.address);
      expect(stakeInfo.amount).to.equal(stakeAmount1 + stakeAmount2);
      expect(await stakingContract.totalStaked()).to.equal(stakeAmount1 + stakeAmount2);
    });
  });

  describe("Reward Calculation", function () {
    it("Should calculate pending rewards correctly", async function () {
      const { stakingToken, stakingContract, rewardToken, user1, rewardRate } =
        await loadFixture(deployStakingSystemFixture);

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      await time.increase(10);

      const expectedRewards = (stakeAmount * rewardRate * 10n) / ethers.parseEther("1");
      const pendingRewards = await stakingContract.calculatePendingRewards(user1.address);

      expect(pendingRewards).to.equal(expectedRewards);
    });

    it("Should return zero rewards for non-stakers", async function () {
      const { stakingContract, user1 } = await loadFixture(deployStakingSystemFixture);

      const pendingRewards = await stakingContract.calculatePendingRewards(user1.address);
      expect(pendingRewards).to.equal(0);
    });

    it("Should accumulate rewards over time", async function () {
      const { stakingToken, stakingContract, user1, rewardRate } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      await time.increase(5);
      const rewards1 = await stakingContract.calculatePendingRewards(user1.address);

      await time.increase(5);
      const rewards2 = await stakingContract.calculatePendingRewards(user1.address);

      expect(rewards2).to.be.greaterThan(rewards1);
    });
  });

  describe("Claiming Rewards", function () {
    it("Should allow users to claim rewards", async function () {
      const { stakingToken, stakingContract, rewardToken, user1, rewardRate } =
        await loadFixture(deployStakingSystemFixture);

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      await time.increase(10);

      const expectedRewards = (stakeAmount * rewardRate * 10n) / ethers.parseEther("1");
      await stakingContract.connect(user1).claimRewards();

      const actualRewards = await rewardToken.balanceOf(user1.address);
      expect(actualRewards).to.be.gte(expectedRewards);
      expect(actualRewards).to.be.lte((stakeAmount * rewardRate * 12n) / ethers.parseEther("1"));
    });

    it("Should emit RewardClaimed event", async function () {
      const { stakingToken, stakingContract, user1, rewardRate } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      await time.increase(10);

      await expect(stakingContract.connect(user1).claimRewards())
        .to.emit(stakingContract, "RewardClaimed")
        .withArgs(user1.address, anyValue, anyValue);
    });

    it("Should reset pending rewards after claiming", async function () {
      const { stakingToken, stakingContract, user1 } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      await time.increase(10);
      await stakingContract.connect(user1).claimRewards();

      const pendingRewards = await stakingContract.calculatePendingRewards(user1.address);
      expect(pendingRewards).to.be.lt(ethers.parseEther("0.0001")); 
    });

    it("Should revert if user has no staked tokens", async function () {
      const { stakingContract, user1 } = await loadFixture(deployStakingSystemFixture);

      await expect(stakingContract.connect(user1).claimRewards()).to.be.revertedWith(
        "No staked tokens"
      );
    });

    it("Should claim rewards automatically when staking more tokens", async function () {
      const { stakingToken, stakingContract, rewardToken, user1, rewardRate } =
        await loadFixture(deployStakingSystemFixture);

      const stakeAmount1 = ethers.parseEther("1000");
      await stakingToken
        .connect(user1)
        .approve(await stakingContract.getAddress(), stakeAmount1 * 2n);
      await stakingContract.connect(user1).stake(stakeAmount1);

      await time.increase(10);
      const expectedRewards = (stakeAmount1 * rewardRate * 10n) / ethers.parseEther("1");

      await stakingContract.connect(user1).stake(stakeAmount1);

      const actualRewards = await rewardToken.balanceOf(user1.address);
      expect(actualRewards).to.be.gte(expectedRewards);
      expect(actualRewards).to.be.lte((stakeAmount1 * rewardRate * 12n) / ethers.parseEther("1"));
    });
  });

  describe("Unstaking", function () {
    it("Should allow users to unstake after minimum period", async function () {
      const { stakingToken, stakingContract, user1, minStakingPeriod } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      await time.increase(minStakingPeriod + 1);

      await stakingContract.connect(user1).unstake(stakeAmount);

      expect(await stakingToken.balanceOf(user1.address)).to.equal(ethers.parseEther("10000"));
      expect(await stakingContract.totalStaked()).to.equal(0);
    });

    it("Should revert if trying to unstake before minimum period", async function () {
      const { stakingToken, stakingContract, user1, minStakingPeriod } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      const timeToIncrease = Number(minStakingPeriod) - 2;
      if (timeToIncrease > 0) {
        await time.increase(timeToIncrease);
      }

      await expect(stakingContract.connect(user1).unstake(stakeAmount)).to.be.revertedWith(
        "Minimum staking period not met"
      );
    });

    it("Should revert if trying to unstake more than staked", async function () {
      const { stakingToken, stakingContract, user1, minStakingPeriod } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      await time.increase(minStakingPeriod + 1);

      await expect(
        stakingContract.connect(user1).unstake(ethers.parseEther("2000"))
      ).to.be.revertedWith("Insufficient staked amount");
    });

    it("Should claim rewards before unstaking", async function () {
      const { stakingToken, stakingContract, rewardToken, user1, rewardRate, minStakingPeriod } =
        await loadFixture(deployStakingSystemFixture);

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      await time.increase(minStakingPeriod + 10);
      const expectedRewards = (stakeAmount * rewardRate * BigInt(minStakingPeriod + 10)) / ethers.parseEther("1");

      await stakingContract.connect(user1).unstake(stakeAmount);

      expect(await rewardToken.balanceOf(user1.address)).to.be.gte(expectedRewards);
    });

    it("Should allow partial unstaking", async function () {
      const { stakingToken, stakingContract, user1, minStakingPeriod } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount = ethers.parseEther("1000");
      const unstakeAmount = ethers.parseEther("300");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      await time.increase(minStakingPeriod + 1);

      await stakingContract.connect(user1).unstake(unstakeAmount);

      const stakeInfo = await stakingContract.getUserStakeInfo(user1.address);
      expect(stakeInfo.amount).to.equal(stakeAmount - unstakeAmount);
      expect(await stakingToken.balanceOf(user1.address)).to.equal(
        ethers.parseEther("10000") - stakeAmount + unstakeAmount
      );
    });

    it("Should emit Unstaked event", async function () {
      const { stakingToken, stakingContract, user1, minStakingPeriod } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      await time.increase(minStakingPeriod + 1);

      await expect(stakingContract.connect(user1).unstake(stakeAmount))
        .to.emit(stakingContract, "Unstaked")
        .withArgs(user1.address, stakeAmount, anyValue);
    });
  });

  describe("Multiple Users", function () {
    it("Should handle multiple users staking independently", async function () {
      const { stakingToken, stakingContract, user1, user2, rewardRate } = await loadFixture(
        deployStakingSystemFixture
      );

      const stakeAmount1 = ethers.parseEther("1000");
      const stakeAmount2 = ethers.parseEther("2000");

      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount1);
      await stakingToken.connect(user2).approve(await stakingContract.getAddress(), stakeAmount2);

      await stakingContract.connect(user1).stake(stakeAmount1);
      await stakingContract.connect(user2).stake(stakeAmount2);

      expect(await stakingContract.totalStaked()).to.equal(stakeAmount1 + stakeAmount2);

      await time.increase(10);

      const rewards1 = await stakingContract.calculatePendingRewards(user1.address);
      const rewards2 = await stakingContract.calculatePendingRewards(user2.address);

      expect(rewards2).to.be.greaterThan(rewards1);
      const expectedRewards2 = (rewards1 * stakeAmount2) / stakeAmount1;
      const variance = (stakeAmount2 * rewardRate * 2n) / ethers.parseEther("1");
      expect(rewards2).to.be.gte(expectedRewards2 - variance);
      expect(rewards2).to.be.lte(expectedRewards2 + variance);
    });
  });

  describe("Contract Statistics", function () {
    it("Should return correct contract statistics", async function () {
      const { stakingToken, stakingContract, user1, rewardRate, minStakingPeriod } =
        await loadFixture(deployStakingSystemFixture);

      const stakeAmount = ethers.parseEther("1000");
      await stakingToken.connect(user1).approve(await stakingContract.getAddress(), stakeAmount);
      await stakingContract.connect(user1).stake(stakeAmount);

      const stats = await stakingContract.getContractStats();
      expect(stats._totalStaked).to.equal(stakeAmount);
      expect(stats._rewardRate).to.equal(rewardRate);
      expect(stats._minStakingPeriod).to.equal(minStakingPeriod);
    });
  });

  describe("Reward Rate Update", function () {
    it("Should allow updating reward rate", async function () {
      const { stakingContract, rewardRate } = await loadFixture(deployStakingSystemFixture);

      const newRewardRate = rewardRate * 2n;
      await stakingContract.updateRewardRate(newRewardRate);

      expect(await stakingContract.rewardRate()).to.equal(newRewardRate);
    });

    it("Should emit RewardRateUpdated event", async function () {
      const { stakingContract, rewardRate } = await loadFixture(deployStakingSystemFixture);

      const newRewardRate = rewardRate * 2n;
      await expect(stakingContract.updateRewardRate(newRewardRate))
        .to.emit(stakingContract, "RewardRateUpdated")
        .withArgs(newRewardRate, anyValue);
    });

    it("Should revert if new reward rate is zero", async function () {
      const { stakingContract } = await loadFixture(deployStakingSystemFixture);

      await expect(stakingContract.updateRewardRate(0)).to.be.revertedWith(
        "Reward rate must be greater than 0"
      );
    });
  });
});

