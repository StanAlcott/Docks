const Web3 = require('web3');
const { ethers } = require('ethers');
const logger = require('../utils/logger');

class BlockchainService {
  constructor() {
    this.providers = {};
    this.contracts = {};
    this.initializeProviders();
  }

  initializeProviders() {
    // Initialize providers for different networks
    const networks = {
      ethereum: process.env.ETHEREUM_RPC_URL,
      sepolia: process.env.SEPOLIA_RPC_URL,
      polygon: process.env.POLYGON_RPC_URL,
      bsc: process.env.BSC_RPC_URL,
    };

    Object.entries(networks).forEach(([network, rpcUrl]) => {
      if (rpcUrl) {
        this.providers[network] = new ethers.providers.JsonRpcProvider(rpcUrl);
        logger.info(`Initialized ${network} provider`);
      }
    });
  }

  async getProvider(network = 'ethereum') {
    const provider = this.providers[network];
    if (!provider) {
      throw new Error(`Provider for ${network} not configured`);
    }
    return provider;
  }

  async getSigner(network = 'ethereum', privateKey = null) {
    const provider = await this.getProvider(network);
    if (privateKey) {
      return new ethers.Wallet(privateKey, provider);
    }
    throw new Error('Private key required for signer');
  }

  async getContract(contractName, network = 'ethereum', address = null) {
    const contractKey = `${contractName}_${network}`;
    
    if (this.contracts[contractKey]) {
      return this.contracts[contractKey];
    }

    const provider = await this.getProvider(network);
    const contractAddress = address || process.env[`${contractName.toUpperCase()}_CONTRACT_ADDRESS`];
    
    if (!contractAddress) {
      throw new Error(`Contract address for ${contractName} not configured`);
    }

    // Load contract ABI
    const contractABI = await this.loadContractABI(contractName);
    
    const contract = new ethers.Contract(contractAddress, contractABI, provider);
    this.contracts[contractKey] = contract;
    
    return contract;
  }

  async loadContractABI(contractName) {
    try {
      const fs = require('fs').promises;
      const path = require('path');
      const abiPath = path.join(__dirname, '../../contracts/build/contracts', `${contractName}.json`);
      const contractData = await fs.readFile(abiPath, 'utf8');
      const parsedData = JSON.parse(contractData);
      return parsedData.abi;
    } catch (error) {
      logger.error(`Failed to load ABI for ${contractName}:`, error);
      throw error;
    }
  }

  async createDigitalIdentity(userAddress, username, metadataURI, network = 'ethereum') {
    try {
      const contract = await this.getContract('DigitalIdentity', network);
      const signer = await this.getSigner(network, process.env.PRIVATE_KEY);
      const contractWithSigner = contract.connect(signer);

      const tx = await contractWithSigner.createIdentity(username, metadataURI);
      const receipt = await tx.wait();

      logger.info(`Digital identity created for ${userAddress}:`, receipt);
      return receipt;
    } catch (error) {
      logger.error('Failed to create digital identity:', error);
      throw error;
    }
  }

  async createAsset(assetType, name, description, tokenURI, isTradable, network = 'ethereum') {
    try {
      const contract = await this.getContract('MetaverseAssets', network);
      const signer = await this.getSigner(network, process.env.PRIVATE_KEY);
      const contractWithSigner = contract.connect(signer);

      const tx = await contractWithSigner.createAsset(
        assetType,
        name,
        description,
        tokenURI,
        isTradable
      );
      const receipt = await tx.wait();

      logger.info(`Asset created: ${name}:`, receipt);
      return receipt;
    } catch (error) {
      logger.error('Failed to create asset:', error);
      throw error;
    }
  }

  async listNFT(nftContract, tokenId, price, isERC20, paymentToken, network = 'ethereum') {
    try {
      const marketplace = await this.getContract('NFTMarketplace', network);
      const signer = await this.getSigner(network, process.env.PRIVATE_KEY);
      const contractWithSigner = marketplace.connect(signer);

      const tx = await contractWithSigner.listItem(
        nftContract,
        tokenId,
        price,
        isERC20,
        paymentToken
      );
      const receipt = await tx.wait();

      logger.info(`NFT listed: ${tokenId}:`, receipt);
      return receipt;
    } catch (error) {
      logger.error('Failed to list NFT:', error);
      throw error;
    }
  }

  async createProposal(targets, values, calldatas, description, network = 'ethereum') {
    try {
      const dao = await this.getContract('MetaverseDAO', network);
      const signer = await this.getSigner(network, process.env.PRIVATE_KEY);
      const contractWithSigner = dao.connect(signer);

      const tx = await contractWithSigner.propose(targets, values, calldatas, description);
      const receipt = await tx.wait();

      logger.info(`Proposal created:`, receipt);
      return receipt;
    } catch (error) {
      logger.error('Failed to create proposal:', error);
      throw error;
    }
  }

  async vote(proposalId, support, network = 'ethereum') {
    try {
      const dao = await this.getContract('MetaverseDAO', network);
      const signer = await this.getSigner(network, process.env.PRIVATE_KEY);
      const contractWithSigner = dao.connect(signer);

      const tx = await contractWithSigner.vote(proposalId, support);
      const receipt = await tx.wait();

      logger.info(`Vote cast for proposal ${proposalId}:`, receipt);
      return receipt;
    } catch (error) {
      logger.error('Failed to vote:', error);
      throw error;
    }
  }

  async getBalance(address, network = 'ethereum') {
    try {
      const provider = await this.getProvider(network);
      const balance = await provider.getBalance(address);
      return ethers.utils.formatEther(balance);
    } catch (error) {
      logger.error('Failed to get balance:', error);
      throw error;
    }
  }

  async getTokenBalance(tokenAddress, userAddress, network = 'ethereum') {
    try {
      const provider = await this.getProvider(network);
      const tokenContract = new ethers.Contract(
        tokenAddress,
        ['function balanceOf(address) view returns (uint256)'],
        provider
      );
      const balance = await tokenContract.balanceOf(userAddress);
      return balance.toString();
    } catch (error) {
      logger.error('Failed to get token balance:', error);
      throw error;
    }
  }

  async estimateGas(contract, method, params, network = 'ethereum') {
    try {
      const provider = await this.getProvider(network);
      const gasEstimate = await contract.estimateGas[method](...params);
      return gasEstimate;
    } catch (error) {
      logger.error('Failed to estimate gas:', error);
      throw error;
    }
  }

  async waitForTransaction(txHash, network = 'ethereum') {
    try {
      const provider = await this.getProvider(network);
      const receipt = await provider.waitForTransaction(txHash);
      return receipt;
    } catch (error) {
      logger.error('Failed to wait for transaction:', error);
      throw error;
    }
  }

  async getTransactionReceipt(txHash, network = 'ethereum') {
    try {
      const provider = await this.getProvider(network);
      const receipt = await provider.getTransactionReceipt(txHash);
      return receipt;
    } catch (error) {
      logger.error('Failed to get transaction receipt:', error);
      throw error;
    }
  }

  // Event listening methods
  async listenToEvents(contractName, eventName, callback, network = 'ethereum') {
    try {
      const contract = await this.getContract(contractName, network);
      contract.on(eventName, callback);
      logger.info(`Listening to ${eventName} events on ${contractName}`);
    } catch (error) {
      logger.error('Failed to listen to events:', error);
      throw error;
    }
  }

  async stopListeningToEvents(contractName, eventName, network = 'ethereum') {
    try {
      const contract = await this.getContract(contractName, network);
      contract.removeAllListeners(eventName);
      logger.info(`Stopped listening to ${eventName} events on ${contractName}`);
    } catch (error) {
      logger.error('Failed to stop listening to events:', error);
      throw error;
    }
  }

  // Utility methods
  isValidAddress(address) {
    return ethers.utils.isAddress(address);
  }

  formatEther(wei) {
    return ethers.utils.formatEther(wei);
  }

  parseEther(ether) {
    return ethers.utils.parseEther(ether);
  }

  formatUnits(value, decimals = 18) {
    return ethers.utils.formatUnits(value, decimals);
  }

  parseUnits(value, decimals = 18) {
    return ethers.utils.parseUnits(value, decimals);
  }

  keccak256(data) {
    return ethers.utils.keccak256(ethers.utils.toUtf8Bytes(data));
  }

  toUtf8Bytes(str) {
    return ethers.utils.toUtf8Bytes(str);
  }

  fromUtf8Bytes(bytes) {
    return ethers.utils.toUtf8String(bytes);
  }
}

module.exports = new BlockchainService();