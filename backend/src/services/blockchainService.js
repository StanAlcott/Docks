const { ethers } = require('ethers');
const logger = require('../utils/logger');

class BlockchainService {
  constructor() {
    this.provider = new ethers.JsonRpcProvider(
      process.env.RPC_URL || 'http://localhost:8545'
    );
    this.chainId = process.env.CHAIN_ID || '31337'; // Local hardhat
    
    // Contract ABIs (simplified for demo)
    this.contractABIs = {
      DigitalIdentity: require('../../contracts/abis/DigitalIdentity.json'),
      MetaverseAssets: require('../../contracts/abis/MetaverseAssets.json'),
      NFTMarketplace: require('../../contracts/abis/NFTMarketplace.json'),
      MetaverseDAO: require('../../contracts/abis/MetaverseDAO.json')
    };
    
    this.contractAddresses = {
      DigitalIdentity: process.env.DIGITAL_IDENTITY_ADDRESS,
      MetaverseAssets: process.env.METAVERSE_ASSETS_ADDRESS,
      NFTMarketplace: process.env.NFT_MARKETPLACE_ADDRESS,
      MetaverseDAO: process.env.METAVERSE_DAO_ADDRESS
    };
    
    this.contracts = {};
    this.initializeContracts();
  }

  /**
   * Initialize contract instances
   */
  initializeContracts() {
    try {
      Object.keys(this.contractABIs).forEach(contractName => {
        const address = this.contractAddresses[contractName];
        if (address) {
          this.contracts[contractName] = new ethers.Contract(
            address,
            this.contractABIs[contractName],
            this.provider
          );
          logger.info(`${contractName} contract initialized at ${address}`);
        }
      });
    } catch (error) {
      logger.error('Contract initialization error:', error);
    }
  }

  /**
   * Get contract instance
   * @param {string} contractName - Name of the contract
   * @returns {Contract} Contract instance
   */
  getContract(contractName) {
    if (!this.contracts[contractName]) {
      throw new Error(`Contract ${contractName} not found or not initialized`);
    }
    return this.contracts[contractName];
  }

  /**
   * Get wallet instance
   * @param {string} privateKey - Private key
   * @returns {Wallet} Wallet instance
   */
  getWallet(privateKey) {
    return new ethers.Wallet(privateKey, this.provider);
  }

  /**
   * Create digital identity
   * @param {string} walletAddress - User's wallet address
   * @param {string} username - Username
   * @param {string} avatarHash - IPFS hash for avatar
   * @param {string} metadataHash - IPFS hash for metadata
   * @returns {Object} Transaction result
   */
  async createDigitalIdentity(walletAddress, username, avatarHash, metadataHash) {
    try {
      const contract = this.getContract('DigitalIdentity');
      
      // For demo purposes, we'll simulate the transaction
      const tx = await contract.createIdentity.populateTransaction(
        username,
        avatarHash,
        metadataHash
      );
      
      logger.info(`Digital identity creation initiated for ${username}`);
      
      return {
        success: true,
        transaction: tx,
        message: 'Digital identity creation initiated'
      };
    } catch (error) {
      logger.error('Create digital identity error:', error);
      throw error;
    }
  }

  /**
   * Mint NFT asset
   * @param {string} to - Recipient address
   * @param {Object} assetData - Asset data
   * @returns {Object} Transaction result
   */
  async mintAsset(to, assetData) {
    try {
      const contract = this.getContract('MetaverseAssets');
      
      const tx = await contract.mintAsset.populateTransaction(
        to,
        assetData.type, // AssetType enum
        assetData.name,
        assetData.description,
        assetData.metadataHash,
        assetData.rarity,
        assetData.value,
        assetData.isTradeable
      );
      
      logger.info(`Asset minting initiated for ${assetData.name}`);
      
      return {
        success: true,
        transaction: tx,
        message: 'Asset minting initiated'
      };
    } catch (error) {
      logger.error('Mint asset error:', error);
      throw error;
    }
  }

  /**
   * List asset for sale
   * @param {string} nftContract - NFT contract address
   * @param {number} tokenId - Token ID
   * @param {string} price - Sale price in wei
   * @returns {Object} Transaction result
   */
  async listAssetForSale(nftContract, tokenId, price) {
    try {
      const contract = this.getContract('NFTMarketplace');
      
      const tx = await contract.listItem.populateTransaction(
        nftContract,
        tokenId,
        price
      );
      
      logger.info(`Asset listing initiated for token ${tokenId}`);
      
      return {
        success: true,
        transaction: tx,
        message: 'Asset listing initiated'
      };
    } catch (error) {
      logger.error('List asset error:', error);
      throw error;
    }
  }

  /**
   * Buy asset
   * @param {number} itemId - Market item ID
   * @param {string} price - Purchase price in wei
   * @returns {Object} Transaction result
   */
  async buyAsset(itemId, price) {
    try {
      const contract = this.getContract('NFTMarketplace');
      
      const tx = await contract.buyItem.populateTransaction(itemId, {
        value: price
      });
      
      logger.info(`Asset purchase initiated for item ${itemId}`);
      
      return {
        success: true,
        transaction: tx,
        message: 'Asset purchase initiated'
      };
    } catch (error) {
      logger.error('Buy asset error:', error);
      throw error;
    }
  }

  /**
   * Create auction
   * @param {string} nftContract - NFT contract address
   * @param {number} tokenId - Token ID
   * @param {string} startingBid - Starting bid in wei
   * @param {number} duration - Duration in seconds
   * @returns {Object} Transaction result
   */
  async createAuction(nftContract, tokenId, startingBid, duration) {
    try {
      const contract = this.getContract('NFTMarketplace');
      
      const tx = await contract.createAuction.populateTransaction(
        nftContract,
        tokenId,
        startingBid,
        duration
      );
      
      logger.info(`Auction creation initiated for token ${tokenId}`);
      
      return {
        success: true,
        transaction: tx,
        message: 'Auction creation initiated'
      };
    } catch (error) {
      logger.error('Create auction error:', error);
      throw error;
    }
  }

  /**
   * Place bid on auction
   * @param {number} auctionId - Auction ID
   * @param {string} bidAmount - Bid amount in wei
   * @returns {Object} Transaction result
   */
  async placeBid(auctionId, bidAmount) {
    try {
      const contract = this.getContract('NFTMarketplace');
      
      const tx = await contract.placeBid.populateTransaction(auctionId, {
        value: bidAmount
      });
      
      logger.info(`Bid placed on auction ${auctionId}`);
      
      return {
        success: true,
        transaction: tx,
        message: 'Bid placed successfully'
      };
    } catch (error) {
      logger.error('Place bid error:', error);
      throw error;
    }
  }

  /**
   * Get user's digital identity
   * @param {string} walletAddress - Wallet address
   * @returns {Object} Identity data
   */
  async getDigitalIdentity(walletAddress) {
    try {
      const contract = this.getContract('DigitalIdentity');
      
      const identity = await contract.getIdentityByAddress(walletAddress);
      
      return {
        id: identity.id.toString(),
        owner: identity.owner,
        username: identity.username,
        avatarHash: identity.avatarHash,
        metadataHash: identity.metadataHash,
        isActive: identity.isActive,
        createdAt: new Date(identity.createdAt * 1000),
        lastUpdated: new Date(identity.lastUpdated * 1000)
      };
    } catch (error) {
      logger.error('Get digital identity error:', error);
      throw error;
    }
  }

  /**
   * Get asset details
   * @param {number} tokenId - Token ID
   * @returns {Object} Asset data
   */
  async getAssetDetails(tokenId) {
    try {
      const contract = this.getContract('MetaverseAssets');
      
      const asset = await contract.getAsset(tokenId);
      
      return {
        tokenId: asset.tokenId.toString(),
        assetType: asset.assetType,
        creator: asset.creator,
        name: asset.name,
        description: asset.description,
        metadataHash: asset.metadataHash,
        rarity: asset.rarity.toString(),
        value: asset.value.toString(),
        isTradeable: asset.isTradeable,
        createdAt: new Date(asset.createdAt * 1000)
      };
    } catch (error) {
      logger.error('Get asset details error:', error);
      throw error;
    }
  }

  /**
   * Get market item details
   * @param {number} itemId - Market item ID
   * @returns {Object} Market item data
   */
  async getMarketItem(itemId) {
    try {
      const contract = this.getContract('NFTMarketplace');
      
      const item = await contract.getMarketItem(itemId);
      
      return {
        itemId: item.itemId.toString(),
        nftContract: item.nftContract,
        tokenId: item.tokenId.toString(),
        seller: item.seller,
        buyer: item.buyer,
        price: item.price.toString(),
        isActive: item.isActive,
        createdAt: new Date(item.createdAt * 1000),
        soldAt: item.soldAt > 0 ? new Date(item.soldAt * 1000) : null
      };
    } catch (error) {
      logger.error('Get market item error:', error);
      throw error;
    }
  }

  /**
   * Get network information
   * @returns {Object} Network info
   */
  async getNetworkInfo() {
    try {
      const network = await this.provider.getNetwork();
      const blockNumber = await this.provider.getBlockNumber();
      
      return {
        name: network.name,
        chainId: network.chainId.toString(),
        blockNumber,
        rpcUrl: this.provider.connection.url
      };
    } catch (error) {
      logger.error('Get network info error:', error);
      throw error;
    }
  }

  /**
   * Estimate gas for transaction
   * @param {Object} transaction - Transaction object
   * @returns {string} Gas estimate
   */
  async estimateGas(transaction) {
    try {
      const gasEstimate = await this.provider.estimateGas(transaction);
      return gasEstimate.toString();
    } catch (error) {
      logger.error('Gas estimation error:', error);
      throw error;
    }
  }

  /**
   * Get current gas price
   * @returns {string} Gas price in wei
   */
  async getGasPrice() {
    try {
      const feeData = await this.provider.getFeeData();
      return feeData.gasPrice?.toString() || '0';
    } catch (error) {
      logger.error('Get gas price error:', error);
      throw error;
    }
  }
}

module.exports = new BlockchainService();
