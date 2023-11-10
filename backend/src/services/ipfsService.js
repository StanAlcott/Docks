const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

class IPFSService {
  constructor() {
    this.gateway = process.env.IPFS_URL || 'https://ipfs.infura.io:5001';
    this.projectId = process.env.IPFS_PROJECT_ID;
    this.projectSecret = process.env.IPFS_PROJECT_SECRET;
    this.publicGateway = 'https://ipfs.io/ipfs/';
  }

  async uploadFile(filePath, fileName = null) {
    try {
      const formData = new FormData();
      const fileStream = fs.createReadStream(filePath);
      
      formData.append('file', fileStream, fileName || path.basename(filePath));

      const response = await axios.post(`${this.gateway}/api/v0/add`, formData, {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Basic ${Buffer.from(`${this.projectId}:${this.projectSecret}`).toString('base64')}`
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });

      const hash = response.data.Hash;
      logger.info(`File uploaded to IPFS: ${hash}`);
      
      return {
        hash,
        url: `${this.publicGateway}${hash}`,
        size: response.data.Size
      };
    } catch (error) {
      logger.error('Failed to upload file to IPFS:', error);
      throw error;
    }
  }

  async uploadBuffer(buffer, fileName) {
    try {
      const formData = new FormData();
      formData.append('file', buffer, fileName);

      const response = await axios.post(`${this.gateway}/api/v0/add`, formData, {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Basic ${Buffer.from(`${this.projectId}:${this.projectSecret}`).toString('base64')}`
        },
      });

      const hash = response.data.Hash;
      logger.info(`Buffer uploaded to IPFS: ${hash}`);
      
      return {
        hash,
        url: `${this.publicGateway}${hash}`,
        size: response.data.Size
      };
    } catch (error) {
      logger.error('Failed to upload buffer to IPFS:', error);
      throw error;
    }
  }

  async uploadJSON(data, fileName = 'data.json') {
    try {
      const jsonString = JSON.stringify(data, null, 2);
      const buffer = Buffer.from(jsonString, 'utf8');
      
      return await this.uploadBuffer(buffer, fileName);
    } catch (error) {
      logger.error('Failed to upload JSON to IPFS:', error);
      throw error;
    }
  }

  async pinFile(hash) {
    try {
      const response = await axios.post(`${this.gateway}/api/v0/pin/add`, null, {
        params: { arg: hash },
        headers: {
          'Authorization': `Basic ${Buffer.from(`${this.projectId}:${this.projectSecret}`).toString('base64')}`
        }
      });

      logger.info(`File pinned: ${hash}`);
      return response.data;
    } catch (error) {
      logger.error('Failed to pin file:', error);
      throw error;
    }
  }

  async unpinFile(hash) {
    try {
      const response = await axios.post(`${this.gateway}/api/v0/pin/rm`, null, {
        params: { arg: hash },
        headers: {
          'Authorization': `Basic ${Buffer.from(`${this.projectId}:${this.projectSecret}`).toString('base64')}`
        }
      });

      logger.info(`File unpinned: ${hash}`);
      return response.data;
    } catch (error) {
      logger.error('Failed to unpin file:', error);
      throw error;
    }
  }

  async getFile(hash) {
    try {
      const response = await axios.get(`${this.publicGateway}${hash}`, {
        responseType: 'arraybuffer'
      });

      return response.data;
    } catch (error) {
      logger.error('Failed to get file from IPFS:', error);
      throw error;
    }
  }

  async getJSON(hash) {
    try {
      const response = await axios.get(`${this.publicGateway}${hash}`);
      return response.data;
    } catch (error) {
      logger.error('Failed to get JSON from IPFS:', error);
      throw error;
    }
  }

  async getFileInfo(hash) {
    try {
      const response = await axios.post(`${this.gateway}/api/v0/object/stat`, null, {
        params: { arg: hash },
        headers: {
          'Authorization': `Basic ${Buffer.from(`${this.projectId}:${this.projectSecret}`).toString('base64')}`
        }
      });

      return response.data;
    } catch (error) {
      logger.error('Failed to get file info from IPFS:', error);
      throw error;
    }
  }

  async uploadAssetMetadata(assetData) {
    try {
      const metadata = {
        name: assetData.name,
        description: assetData.description,
        image: assetData.image,
        attributes: assetData.attributes || [],
        properties: assetData.properties || {},
        external_url: assetData.external_url,
        animation_url: assetData.animation_url,
        background_color: assetData.background_color,
        youtube_url: assetData.youtube_url,
      };

      return await this.uploadJSON(metadata, `${assetData.name}_metadata.json`);
    } catch (error) {
      logger.error('Failed to upload asset metadata:', error);
      throw error;
    }
  }

  async uploadUserProfile(userData) {
    try {
      const profile = {
        username: userData.username,
        bio: userData.bio,
        avatar: userData.avatar,
        banner: userData.banner,
        social_links: userData.social_links || {},
        preferences: userData.preferences || {},
        created_at: userData.created_at,
        updated_at: new Date().toISOString(),
      };

      return await this.uploadJSON(profile, `${userData.username}_profile.json`);
    } catch (error) {
      logger.error('Failed to upload user profile:', error);
      throw error;
    }
  }

  async uploadWorldData(worldData) {
    try {
      const world = {
        name: worldData.name,
        description: worldData.description,
        thumbnail: worldData.thumbnail,
        scene_data: worldData.scene_data,
        assets: worldData.assets || [],
        settings: worldData.settings || {},
        created_by: worldData.created_by,
        created_at: worldData.created_at,
        updated_at: new Date().toISOString(),
      };

      return await this.uploadJSON(world, `${worldData.name}_world.json`);
    } catch (error) {
      logger.error('Failed to upload world data:', error);
      throw error;
    }
  }

  async uploadProposalData(proposalData) {
    try {
      const proposal = {
        title: proposalData.title,
        description: proposalData.description,
        proposer: proposalData.proposer,
        targets: proposalData.targets,
        values: proposalData.values,
        calldatas: proposalData.calldatas,
        created_at: proposalData.created_at,
        voting_period: proposalData.voting_period,
        category: proposalData.category,
        tags: proposalData.tags || [],
      };

      return await this.uploadJSON(proposal, `proposal_${proposalData.id}.json`);
    } catch (error) {
      logger.error('Failed to upload proposal data:', error);
      throw error;
    }
  }

  async batchUpload(files) {
    try {
      const results = [];
      
      for (const file of files) {
        try {
          const result = await this.uploadFile(file.path, file.name);
          results.push({
            success: true,
            file: file.name,
            hash: result.hash,
            url: result.url
          });
        } catch (error) {
          results.push({
            success: false,
            file: file.name,
            error: error.message
          });
        }
      }

      return results;
    } catch (error) {
      logger.error('Failed to batch upload files:', error);
      throw error;
    }
  }

  async validateHash(hash) {
    try {
      // Check if hash is valid IPFS hash format
      const ipfsHashRegex = /^Qm[1-9A-HJ-NP-Za-km-z]{44}$/;
      return ipfsHashRegex.test(hash);
    } catch (error) {
      return false;
    }
  }

  async getPinnedFiles() {
    try {
      const response = await axios.post(`${this.gateway}/api/v0/pin/ls`, null, {
        headers: {
          'Authorization': `Basic ${Buffer.from(`${this.projectId}:${this.projectSecret}`).toString('base64')}`
        }
      });

      return response.data.Keys;
    } catch (error) {
      logger.error('Failed to get pinned files:', error);
      throw error;
    }
  }

  async cleanupOldFiles(olderThanDays = 30) {
    try {
      const pinnedFiles = await this.getPinnedFiles();
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

      const filesToUnpin = [];

      for (const [hash, info] of Object.entries(pinnedFiles)) {
        if (info.Type === 'recursive') {
          // Get file info to check creation date
          try {
            const fileInfo = await this.getFileInfo(hash);
            const createdDate = new Date(fileInfo.CumulativeSize * 1000); // Rough estimate
            
            if (createdDate < cutoffDate) {
              filesToUnpin.push(hash);
            }
          } catch (error) {
            logger.warn(`Could not get info for file ${hash}:`, error.message);
          }
        }
      }

      // Unpin old files
      for (const hash of filesToUnpin) {
        try {
          await this.unpinFile(hash);
          logger.info(`Cleaned up old file: ${hash}`);
        } catch (error) {
          logger.warn(`Failed to unpin file ${hash}:`, error.message);
        }
      }

      return filesToUnpin.length;
    } catch (error) {
      logger.error('Failed to cleanup old files:', error);
      throw error;
    }
  }
}

module.exports = new IPFSService();
