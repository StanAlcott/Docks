const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('DigitalIdentity', function () {
  let digitalIdentity;
  let owner;
  let user1;
  let user2;

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    const DigitalIdentity = await ethers.getContractFactory('DigitalIdentity');
    digitalIdentity = await DigitalIdentity.deploy();
    await digitalIdentity.deployed();
  });

  describe('Deployment', function () {
    it('Should set the right owner', async function () {
      expect(await digitalIdentity.owner()).to.equal(owner.address);
    });

    it('Should start with zero identities', async function () {
      expect(await digitalIdentity.getTotalIdentities()).to.equal(0);
    });
  });

  describe('Identity Creation', function () {
    it('Should create a new identity successfully', async function () {
      const username = 'testuser';
      const avatarHash = 'QmTestAvatarHash';
      const metadataHash = 'QmTestMetadataHash';

      await expect(
        digitalIdentity.connect(user1).createIdentity(username, avatarHash, metadataHash)
      )
        .to.emit(digitalIdentity, 'IdentityCreated')
        .withArgs(1, user1.address, username);

      const identity = await digitalIdentity.getIdentityByAddress(user1.address);
      expect(identity.id).to.equal(1);
      expect(identity.owner).to.equal(user1.address);
      expect(identity.username).to.equal(username);
      expect(identity.avatarHash).to.equal(avatarHash);
      expect(identity.metadataHash).to.equal(metadataHash);
      expect(identity.isActive).to.be.true;

      expect(await digitalIdentity.getTotalIdentities()).to.equal(1);
      expect(await digitalIdentity.hasActiveIdentity(user1.address)).to.be.true;
    });

    it('Should fail to create identity with empty username', async function () {
      await expect(
        digitalIdentity.connect(user1).createIdentity('', 'avatarHash', 'metadataHash')
      ).to.be.revertedWith('Username cannot be empty');
    });

    it('Should fail to create identity with existing username', async function () {
      const username = 'testuser';
      await digitalIdentity.connect(user1).createIdentity(username, 'avatar1', 'metadata1');

      await expect(
        digitalIdentity.connect(user2).createIdentity(username, 'avatar2', 'metadata2')
      ).to.be.revertedWith('Username already exists');
    });

    it('Should fail to create second identity for same address', async function () {
      await digitalIdentity.connect(user1).createIdentity('user1', 'avatar1', 'metadata1');

      await expect(
        digitalIdentity.connect(user1).createIdentity('user2', 'avatar2', 'metadata2')
      ).to.be.revertedWith('Address already has an identity');
    });
  });

  describe('Identity Updates', function () {
    beforeEach(async function () {
      await digitalIdentity.connect(user1).createIdentity('testuser', 'avatar1', 'metadata1');
    });

    it('Should update identity successfully', async function () {
      const newAvatarHash = 'QmNewAvatarHash';
      const newMetadataHash = 'QmNewMetadataHash';

      await expect(
        digitalIdentity.connect(user1).updateIdentity(newAvatarHash, newMetadataHash)
      )
        .to.emit(digitalIdentity, 'IdentityUpdated')
        .withArgs(1, user1.address);

      const identity = await digitalIdentity.getIdentityByAddress(user1.address);
      expect(identity.avatarHash).to.equal(newAvatarHash);
      expect(identity.metadataHash).to.equal(newMetadataHash);
    });

    it('Should fail to update non-existent identity', async function () {
      await expect(
        digitalIdentity.connect(user2).updateIdentity('newAvatar', 'newMetadata')
      ).to.be.revertedWith('Identity does not exist');
    });

    it('Should fail to update inactive identity', async function () {
      await digitalIdentity.connect(user1).deactivateIdentity();

      await expect(
        digitalIdentity.connect(user1).updateIdentity('newAvatar', 'newMetadata')
      ).to.be.revertedWith('Identity is not active');
    });
  });

  describe('Identity Deactivation', function () {
    beforeEach(async function () {
      await digitalIdentity.connect(user1).createIdentity('testuser', 'avatar1', 'metadata1');
    });

    it('Should deactivate identity successfully', async function () {
      await expect(digitalIdentity.connect(user1).deactivateIdentity())
        .to.emit(digitalIdentity, 'IdentityDeactivated')
        .withArgs(1, user1.address);

      const identity = await digitalIdentity.getIdentityByAddress(user1.address);
      expect(identity.isActive).to.be.false;
      expect(await digitalIdentity.hasActiveIdentity(user1.address)).to.be.false;
    });

    it('Should fail to deactivate non-existent identity', async function () {
      await expect(
        digitalIdentity.connect(user2).deactivateIdentity()
      ).to.be.revertedWith('Identity does not exist');
    });

    it('Should fail to deactivate already inactive identity', async function () {
      await digitalIdentity.connect(user1).deactivateIdentity();

      await expect(
        digitalIdentity.connect(user1).deactivateIdentity()
      ).to.be.revertedWith('Identity is already inactive');
    });
  });

  describe('Multiple Identities', function () {
    it('Should handle multiple identities correctly', async function () {
      await digitalIdentity.connect(user1).createIdentity('user1', 'avatar1', 'metadata1');
      await digitalIdentity.connect(user2).createIdentity('user2', 'avatar2', 'metadata2');

      expect(await digitalIdentity.getTotalIdentities()).to.equal(2);

      const identity1 = await digitalIdentity.getIdentityByAddress(user1.address);
      const identity2 = await digitalIdentity.getIdentityByAddress(user2.address);

      expect(identity1.id).to.equal(1);
      expect(identity2.id).to.equal(2);
      expect(identity1.username).to.equal('user1');
      expect(identity2.username).to.equal('user2');
    });
  });
});
