import { ethers } from "hardhat";

async function main() {
  const tokenAddress = process.env.TOKEN_ADDRESS || "";
  const amount = process.env.AMOUNT || ethers.parseEther("10000").toString();
  const recipient = process.env.RECIPIENT || "";

  if (!tokenAddress) {
    console.error("Please provide TOKEN_ADDRESS");
    console.error("Usage: TOKEN_ADDRESS=<address> [AMOUNT=<amount>] [RECIPIENT=<address>] npx hardhat run scripts/mintTokens.ts");
    process.exit(1);
  }

  const [signer] = await ethers.getSigners();
  const recipientAddress = recipient || signer.address;

  console.log("Minting tokens...");
  console.log("Token address:", tokenAddress);
  console.log("Recipient:", recipientAddress);
  console.log("Amount:", ethers.formatEther(amount), "tokens");

  const StakingToken = await ethers.getContractFactory("StakingToken");
  const RewardToken = await ethers.getContractFactory("RewardToken");

  let token;
  try {
    token = StakingToken.attach(tokenAddress);
    await token.name();
  } catch {
    try {
      token = RewardToken.attach(tokenAddress);
      await token.name();
    } catch {
      console.error("Invalid token address or contract not found");
      process.exit(1);
    }
  }

  const tokenName = await token.name();
  const tokenSymbol = await token.symbol();

  console.log("Token:", tokenName, "(", tokenSymbol, ")");

  const balanceBefore = await token.balanceOf(recipientAddress);
  console.log("Balance before:", ethers.formatEther(balanceBefore), "tokens");

  const mintAmount = BigInt(amount);
  console.log("Minting...");
  const mintTx = await token.mint(recipientAddress, mintAmount);
  console.log("Transaction hash:", mintTx.hash);
  
  const receipt = await mintTx.wait();
  console.log("Mint confirmed in block:", receipt?.blockNumber);

  const balanceAfter = await token.balanceOf(recipientAddress);
  console.log("Balance after:", ethers.formatEther(balanceAfter), "tokens");
  console.log("Minted:", ethers.formatEther(balanceAfter - balanceBefore), "tokens");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

