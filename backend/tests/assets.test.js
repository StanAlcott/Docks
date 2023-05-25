const request = require('supertest');
const app = require('../src/server');
const User = require('../src/models/User');
const Asset = require('../src/models/Asset');
const mongoose = require('mongoose');

describe('Assets API', () => {
  let authToken;
  let userId;

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/metaverse_test');
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Asset.deleteMany({});
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Asset.deleteMany({});

    // Create test user and get auth token
    const user = new User({
      walletAddress: '0x1234567890123456789012345678901234567890',
      username: 'testuser',
      email: 'test@example.com',
      identity: {
        verified: true,
        verificationLevel: 1
      }
    });
    await user.save();
    userId = user._id;

    // Mock auth token (in real implementation, this would be a proper JWT)
    authToken = 'mock-jwt-token';
  });

  describe('GET /api/assets', () => {
    beforeEach(async () => {
      // Create test assets
      const assets = [
        {
          tokenId: 1,
          contractAddress: '0xcontract1',
          owner: userId,
          creator: userId,
          type: 'LAND',
          name: 'Virtual Land #1',
          description: 'A beautiful piece of virtual land',
          image: {
            url: 'https://example.com/image1.jpg',
            ipfsHash: 'QmHash1'
          },
          metadata: {
            ipfsHash: 'QmMetadata1',
            properties: {
              rarity: 85,
              value: 1000
            }
          },
          isActive: true
        },
        {
          tokenId: 2,
          contractAddress: '0xcontract2',
          owner: userId,
          creator: userId,
          type: 'BUILDING',
          name: 'Virtual Building #1',
          description: 'A magnificent virtual building',
          image: {
            url: 'https://example.com/image2.jpg',
            ipfsHash: 'QmHash2'
          },
          metadata: {
            ipfsHash: 'QmMetadata2',
            properties: {
              rarity: 75,
              value: 2000
            }
          },
          isActive: true
        }
      ];

      await Asset.insertMany(assets);
    });

    it('should get all assets', async () => {
      const response = await request(app)
        .get('/api/assets')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.assets).toHaveLength(2);
      expect(response.body.pagination.total).toBe(2);
    });

    it('should filter assets by type', async () => {
      const response = await request(app)
        .get('/api/assets?type=LAND')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.assets).toHaveLength(1);
      expect(response.body.assets[0].type).toBe('LAND');
    });

    it('should search assets by name', async () => {
      const response = await request(app)
        .get('/api/assets?search=Virtual Land')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.assets).toHaveLength(1);
      expect(response.body.assets[0].name).toContain('Virtual Land');
    });

    it('should paginate results', async () => {
      const response = await request(app)
        .get('/api/assets?limit=1&page=1')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.assets).toHaveLength(1);
      expect(response.body.pagination.current).toBe(1);
      expect(response.body.pagination.pages).toBe(2);
    });
  });

  describe('GET /api/assets/:id', () => {
    let assetId;

    beforeEach(async () => {
      const asset = new Asset({
        tokenId: 1,
        contractAddress: '0xcontract1',
        owner: userId,
        creator: userId,
        type: 'LAND',
        name: 'Test Asset',
        description: 'Test Description',
        image: {
          url: 'https://example.com/image.jpg',
          ipfsHash: 'QmHash'
        },
        metadata: {
          ipfsHash: 'QmMetadata',
          properties: {
            rarity: 85,
            value: 1000
          }
        },
        isActive: true
      });
      await asset.save();
      assetId = asset._id;
    });

    it('should get asset by ID', async () => {
      const response = await request(app)
        .get(`/api/assets/${assetId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.asset._id).toBe(assetId.toString());
      expect(response.body.asset.name).toBe('Test Asset');
    });

    it('should return 404 for non-existent asset', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/assets/${fakeId}`)
        .expect(404);

      expect(response.body.error).toBe('Not Found');
    });

    it('should increment view count', async () => {
      const asset = await Asset.findById(assetId);
      const initialViews = asset.stats.views;

      await request(app)
        .get(`/api/assets/${assetId}`)
        .expect(200);

      const updatedAsset = await Asset.findById(assetId);
      expect(updatedAsset.stats.views).toBe(initialViews + 1);
    });
  });

  describe('POST /api/assets', () => {
    const assetData = {
      name: 'New Asset',
      description: 'New Asset Description',
      type: 'LAND',
      image: {
        ipfsHash: 'QmNewHash'
      },
      metadata: {
        ipfsHash: 'QmNewMetadata',
        properties: {
          rarity: 90,
          value: 1500
        }
      }
    };

    it('should create new asset with valid data', async () => {
      const response = await request(app)
        .post('/api/assets')
        .set('Authorization', `Bearer ${authToken}`)
        .send(assetData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.asset.name).toBe(assetData.name);
      expect(response.body.asset.owner).toBe(userId.toString());
    });

    it('should reject asset creation without authentication', async () => {
      const response = await request(app)
        .post('/api/assets')
        .send(assetData)
        .expect(401);

      expect(response.body.error).toBe('Unauthorized');
    });

    it('should reject asset with invalid type', async () => {
      const invalidData = {
        ...assetData,
        type: 'INVALID_TYPE'
      };

      const response = await request(app)
        .post('/api/assets')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
    });

    it('should reject asset with empty name', async () => {
      const invalidData = {
        ...assetData,
        name: ''
      };

      const response = await request(app)
        .post('/api/assets')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
    });
  });

  describe('PUT /api/assets/:id', () => {
    let assetId;

    beforeEach(async () => {
      const asset = new Asset({
        tokenId: 1,
        contractAddress: '0xcontract1',
        owner: userId,
        creator: userId,
        type: 'LAND',
        name: 'Original Name',
        description: 'Original Description',
        image: {
          url: 'https://example.com/image.jpg',
          ipfsHash: 'QmHash'
        },
        metadata: {
          ipfsHash: 'QmMetadata',
          properties: {
            rarity: 85,
            value: 1000
          }
        },
        isActive: true
      });
      await asset.save();
      assetId = asset._id;
    });

    it('should update asset with valid data', async () => {
      const updateData = {
        name: 'Updated Name',
        description: 'Updated Description'
      };

      const response = await request(app)
        .put(`/api/assets/${assetId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.asset.name).toBe(updateData.name);
      expect(response.body.asset.description).toBe(updateData.description);
    });

    it('should reject update by non-owner', async () => {
      // Create another user
      const otherUser = new User({
        walletAddress: '0x0987654321098765432109876543210987654321',
        username: 'otheruser',
        email: 'other@example.com'
      });
      await otherUser.save();

      const updateData = {
        name: 'Hacked Name'
      };

      const response = await request(app)
        .put(`/api/assets/${assetId}`)
        .set('Authorization', 'Bearer other-user-token')
        .send(updateData)
        .expect(403);

      expect(response.body.error).toBe('Forbidden');
    });
  });

  describe('DELETE /api/assets/:id', () => {
    let assetId;

    beforeEach(async () => {
      const asset = new Asset({
        tokenId: 1,
        contractAddress: '0xcontract1',
        owner: userId,
        creator: userId,
        type: 'LAND',
        name: 'Test Asset',
        description: 'Test Description',
        image: {
          url: 'https://example.com/image.jpg',
          ipfsHash: 'QmHash'
        },
        metadata: {
          ipfsHash: 'QmMetadata',
          properties: {
            rarity: 85,
            value: 1000
          }
        },
        isActive: true
      });
      await asset.save();
      assetId = asset._id;
    });

    it('should delete asset', async () => {
      const response = await request(app)
        .delete(`/api/assets/${assetId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      const asset = await Asset.findById(assetId);
      expect(asset.isActive).toBe(false);
    });

    it('should reject delete by non-owner', async () => {
      const response = await request(app)
        .delete(`/api/assets/${assetId}`)
        .set('Authorization', 'Bearer other-user-token')
        .expect(403);

      expect(response.body.error).toBe('Forbidden');
    });
  });
});
