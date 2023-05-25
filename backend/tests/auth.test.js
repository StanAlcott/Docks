const request = require('supertest');
const app = require('../src/server');
const User = require('../src/models/User');
const mongoose = require('mongoose');

describe('Authentication API', () => {
  beforeAll(async () => {
    // Connect to test database
    await mongoose.connect(process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/metaverse_test');
  });

  afterAll(async () => {
    // Clean up test database
    await User.deleteMany({});
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clean up before each test
    await User.deleteMany({});
  });

  describe('POST /api/auth/nonce', () => {
    it('should generate nonce for valid wallet address', async () => {
      const walletAddress = '0x1234567890123456789012345678901234567890';
      
      const response = await request(app)
        .post('/api/auth/nonce')
        .send({ walletAddress })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.nonce).toBeDefined();
      expect(typeof response.body.nonce).toBe('string');
      expect(response.body.message).toContain('Please sign this message');
    });

    it('should reject invalid wallet address', async () => {
      const response = await request(app)
        .post('/api/auth/nonce')
        .send({ walletAddress: 'invalid-address' })
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
      expect(response.body.details).toBeDefined();
    });

    it('should reject missing wallet address', async () => {
      const response = await request(app)
        .post('/api/auth/nonce')
        .send({})
        .expect(400);

      expect(response.body.error).toBe('Validation Error');
    });
  });

  describe('POST /api/auth/wallet', () => {
    it('should authenticate user with valid signature', async () => {
      const walletAddress = '0x1234567890123456789012345678901234567890';
      const nonce = '123456';
      const message = `Welcome to Metaverse! Please sign this message to authenticate.\n\nNonce: ${nonce}`;
      
      // Mock signature verification
      const signature = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef12';

      const response = await request(app)
        .post('/api/auth/wallet')
        .send({
          walletAddress,
          signature,
          nonce
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user).toBeDefined();
      expect(response.body.token).toBeDefined();
      expect(response.body.user.walletAddress).toBe(walletAddress);
    });

    it('should create new user if not exists', async () => {
      const walletAddress = '0x1234567890123456789012345678901234567890';
      const nonce = '123456';
      const signature = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef12';

      const response = await request(app)
        .post('/api/auth/wallet')
        .send({
          walletAddress,
          signature,
          nonce
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      
      // Check if user was created in database
      const user = await User.findByWalletAddress(walletAddress);
      expect(user).toBeTruthy();
      expect(user.walletAddress).toBe(walletAddress);
    });

    it('should reject invalid signature', async () => {
      const walletAddress = '0x1234567890123456789012345678901234567890';
      const nonce = '123456';
      const invalidSignature = 'invalid-signature';

      const response = await request(app)
        .post('/api/auth/wallet')
        .send({
          walletAddress,
          signature: invalidSignature,
          nonce
        })
        .expect(401);

      expect(response.body.error).toBe('Authentication Failed');
    });
  });

  describe('POST /api/auth/register', () => {
    it('should register user with additional information', async () => {
      const walletAddress = '0x1234567890123456789012345678901234567890';
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        avatar: 'https://example.com/avatar.jpg'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          walletAddress,
          ...userData
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.user.username).toBe(userData.username);
      expect(response.body.token).toBeDefined();

      // Check if user was created in database
      const user = await User.findByWalletAddress(walletAddress);
      expect(user).toBeTruthy();
      expect(user.username).toBe(userData.username);
    });

    it('should reject duplicate username', async () => {
      const walletAddress1 = '0x1234567890123456789012345678901234567890';
      const walletAddress2 = '0x0987654321098765432109876543210987654321';
      const username = 'testuser';

      // Create first user
      await request(app)
        .post('/api/auth/register')
        .send({
          walletAddress: walletAddress1,
          username
        })
        .expect(201);

      // Try to create second user with same username
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          walletAddress: walletAddress2,
          username
        })
        .expect(409);

      expect(response.body.error).toBe('Conflict');
      expect(response.body.message).toBe('Username already taken');
    });
  });

  describe('GET /api/auth/verify', () => {
    let token;

    beforeEach(async () => {
      // Create a user and get token
      const walletAddress = '0x1234567890123456789012345678901234567890';
      const nonce = '123456';
      const signature = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef12';

      const response = await request(app)
        .post('/api/auth/wallet')
        .send({
          walletAddress,
          signature,
          nonce
        });

      token = response.body.token;
    });

    it('should verify valid token', async () => {
      const response = await request(app)
        .get('/api/auth/verify')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user).toBeDefined();
    });

    it('should reject invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/verify')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.error).toBe('Unauthorized');
    });

    it('should reject missing token', async () => {
      const response = await request(app)
        .get('/api/auth/verify')
        .expect(401);

      expect(response.body.error).toBe('Unauthorized');
    });
  });
});
