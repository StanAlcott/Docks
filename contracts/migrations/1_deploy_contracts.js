const DigitalIdentity = artifacts.require("DigitalIdentity");
const MetaverseAssets = artifacts.require("MetaverseAssets");
const NFTMarketplace = artifacts.require("NFTMarketplace");
const MetaverseToken = artifacts.require("MetaverseToken");
const MetaverseDAO = artifacts.require("MetaverseDAO");
const TimelockController = artifacts.require("TimelockController");

module.exports = async function (deployer, network, accounts) {
  console.log("Deploying contracts...");
  
  // Deploy Digital Identity contract
  await deployer.deploy(DigitalIdentity);
  const digitalIdentity = await DigitalIdentity.deployed();
  console.log("DigitalIdentity deployed at:", digitalIdentity.address);
  
  // Deploy Metaverse Assets NFT contract
  await deployer.deploy(MetaverseAssets);
  const metaverseAssets = await MetaverseAssets.deployed();
  console.log("MetaverseAssets deployed at:", metaverseAssets.address);
  
  // Deploy NFT Marketplace contract
  await deployer.deploy(NFTMarketplace);
  const nftMarketplace = await NFTMarketplace.deployed();
  console.log("NFTMarketplace deployed at:", nftMarketplace.address);
  
  // Deploy Metaverse Token
  await deployer.deploy(MetaverseToken);
  const metaverseToken = await MetaverseToken.deployed();
  console.log("MetaverseToken deployed at:", metaverseToken.address);
  
  // Deploy TimelockController for DAO
  const minDelay = 86400; // 1 day
  const proposers = [accounts[0]]; // Initial proposer
  const executors = [accounts[0]]; // Initial executor
  const admin = accounts[0]; // Admin
  
  await deployer.deploy(TimelockController, minDelay, proposers, executors, admin);
  const timelockController = await TimelockController.deployed();
  console.log("TimelockController deployed at:", timelockController.address);
  
  // Deploy Metaverse DAO
  await deployer.deploy(MetaverseDAO, metaverseToken.address, timelockController.address);
  const metaverseDAO = await MetaverseDAO.deployed();
  console.log("MetaverseDAO deployed at:", metaverseDAO.address);
  
  // Grant DAO proposer and executor roles
  const PROPOSER_ROLE = await timelockController.PROPOSER_ROLE();
  const EXECUTOR_ROLE = await timelockController.EXECUTOR_ROLE();
  
  await timelockController.grantRole(PROPOSER_ROLE, metaverseDAO.address);
  await timelockController.grantRole(EXECUTOR_ROLE, metaverseDAO.address);
  
  console.log("All contracts deployed successfully!");
  console.log("=== Contract Addresses ===");
  console.log("DigitalIdentity:", digitalIdentity.address);
  console.log("MetaverseAssets:", metaverseAssets.address);
  console.log("NFTMarketplace:", nftMarketplace.address);
  console.log("MetaverseToken:", metaverseToken.address);
  console.log("TimelockController:", timelockController.address);
  console.log("MetaverseDAO:", metaverseDAO.address);
};
