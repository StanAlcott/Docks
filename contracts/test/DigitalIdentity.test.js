const DigitalIdentity = artifacts.require('DigitalIdentity');

contract('DigitalIdentity', (accounts) => {
  let digitalIdentity;
  const owner = accounts[0];
  const user1 = accounts[1];
  const user2 = accounts[2];

  beforeEach(async () => {
    digitalIdentity = await DigitalIdentity.new({ from: owner });
  });

  describe('Identity Creation', () => {
    it('should create a new identity for a user', async () => {
      const username = 'testuser';
      const metadataURI = 'ipfs://QmTest123';

      const tx = await digitalIdentity.createIdentity(username, metadataURI, { from: user1 });

      // Check event emission
      assert.equal(tx.logs.length, 1);
      assert.equal(tx.logs[0].event, 'IdentityCreated');
      assert.equal(tx.logs[0].args.id.toNumber(), 1);
      assert.equal(tx.logs[0].args.owner, user1);
      assert.equal(tx.logs[0].args.username, username);
      assert.equal(tx.logs[0].args.metadataURI, metadataURI);

      // Check identity data
      const identity = await digitalIdentity.getIdentity(user1);
      assert.equal(identity.id.toNumber(), 1);
      assert.equal(identity.username, username);
      assert.equal(identity.metadataURI, metadataURI);
      assert.equal(identity.exists, true);
    });

    it('should not allow creating multiple identities for the same address', async () => {
      const username1 = 'testuser1';
      const username2 = 'testuser2';
      const metadataURI = 'ipfs://QmTest123';

      await digitalIdentity.createIdentity(username1, metadataURI, { from: user1 });

      try {
        await digitalIdentity.createIdentity(username2, metadataURI, { from: user1 });
        assert.fail('Should have thrown an error');
      } catch (error) {
        assert.include(error.message, 'Identity already exists for this address');
      }
    });

    it('should increment identity ID correctly', async () => {
      const metadataURI = 'ipfs://QmTest123';

      const tx1 = await digitalIdentity.createIdentity('user1', metadataURI, { from: user1 });
      const tx2 = await digitalIdentity.createIdentity('user2', metadataURI, { from: user2 });

      assert.equal(tx1.logs[0].args.id.toNumber(), 1);
      assert.equal(tx2.logs[0].args.id.toNumber(), 2);
    });
  });

  describe('Identity Updates', () => {
    beforeEach(async () => {
      await digitalIdentity.createIdentity('testuser', 'ipfs://QmTest123', { from: user1 });
    });

    it('should update identity username and metadata', async () => {
      const newUsername = 'updateduser';
      const newMetadataURI = 'ipfs://QmUpdated123';

      const tx = await digitalIdentity.updateIdentity(newUsername, newMetadataURI, { from: user1 });

      // Check event emission
      assert.equal(tx.logs.length, 1);
      assert.equal(tx.logs[0].event, 'IdentityUpdated');
      assert.equal(tx.logs[0].args.id.toNumber(), 1);
      assert.equal(tx.logs[0].args.newUsername, newUsername);
      assert.equal(tx.logs[0].args.newMetadataURI, newMetadataURI);

      // Check updated identity data
      const identity = await digitalIdentity.getIdentity(user1);
      assert.equal(identity.username, newUsername);
      assert.equal(identity.metadataURI, newMetadataURI);
    });

    it('should not allow updating identity for non-existent user', async () => {
      try {
        await digitalIdentity.updateIdentity('newuser', 'ipfs://QmNew123', { from: user2 });
        assert.fail('Should have thrown an error');
      } catch (error) {
        assert.include(error.message, 'No identity found for this address');
      }
    });
  });

  describe('Identity Transfer', () => {
    beforeEach(async () => {
      await digitalIdentity.createIdentity('testuser', 'ipfs://QmTest123', { from: user1 });
    });

    it('should transfer identity ownership', async () => {
      const tx = await digitalIdentity.transferIdentityOwnership(user2, { from: user1 });

      // Check event emission
      assert.equal(tx.logs.length, 1);
      assert.equal(tx.logs[0].event, 'IdentityTransferred');
      assert.equal(tx.logs[0].args.id.toNumber(), 1);
      assert.equal(tx.logs[0].args.oldOwner, user1);
      assert.equal(tx.logs[0].args.newOwner, user2);

      // Check new owner has the identity
      const identity = await digitalIdentity.getIdentity(user2);
      assert.equal(identity.id.toNumber(), 1);
      assert.equal(identity.exists, true);

      // Check old owner no longer has identity
      const oldIdentity = await digitalIdentity.getIdentity(user1);
      assert.equal(oldIdentity.exists, false);
    });

    it('should not allow transferring to zero address', async () => {
      try {
        await digitalIdentity.transferIdentityOwnership('0x0000000000000000000000000000000000000000', { from: user1 });
        assert.fail('Should have thrown an error');
      } catch (error) {
        assert.include(error.message, 'New owner cannot be the zero address');
      }
    });

    it('should not allow transferring to address with existing identity', async () => {
      await digitalIdentity.createIdentity('user2', 'ipfs://QmTest456', { from: user2 });

      try {
        await digitalIdentity.transferIdentityOwnership(user2, { from: user1 });
        assert.fail('Should have thrown an error');
      } catch (error) {
        assert.include(error.message, 'New owner already has an identity');
      }
    });
  });

  describe('Identity Queries', () => {
    beforeEach(async () => {
      await digitalIdentity.createIdentity('testuser', 'ipfs://QmTest123', { from: user1 });
    });

    it('should return identity by address', async () => {
      const identity = await digitalIdentity.getIdentity(user1);
      assert.equal(identity.id.toNumber(), 1);
      assert.equal(identity.username, 'testuser');
      assert.equal(identity.metadataURI, 'ipfs://QmTest123');
      assert.equal(identity.exists, true);
    });

    it('should return empty identity for non-existent address', async () => {
      const identity = await digitalIdentity.getIdentity(user2);
      assert.equal(identity.id.toNumber(), 0);
      assert.equal(identity.username, '');
      assert.equal(identity.metadataURI, '');
      assert.equal(identity.exists, false);
    });

    it('should return identity by ID', async () => {
      const identity = await digitalIdentity.getIdentityById(1);
      assert.equal(identity.owner, user1);
      assert.equal(identity.username, 'testuser');
      assert.equal(identity.metadataURI, 'ipfs://QmTest123');
      assert.equal(identity.exists, true);
    });

    it('should throw error for non-existent ID', async () => {
      try {
        await digitalIdentity.getIdentityById(999);
        assert.fail('Should have thrown an error');
      } catch (error) {
        assert.include(error.message, 'Identity does not exist');
      }
    });
  });

  describe('Access Control', () => {
    it('should only allow owner to call owner functions', async () => {
      try {
        await digitalIdentity.transferOwnership(user1, { from: user2 });
        assert.fail('Should have thrown an error');
      } catch (error) {
        assert.include(error.message, 'Ownable: caller is not the owner');
      }
    });
  });
});
