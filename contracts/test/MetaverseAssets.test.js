const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('MetaverseAssets', function () {
  let metaverseAssets;
  let owner;
  let user1;
  let user2;

  const AssetType = {
    LAND: 0,
    BUILDING: 1,
    AVATAR: 2,
    ITEM: 3,
    WEAPON: 4,
    VEHICLE: 5,
    DECORATION: 6,
  };

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    const MetaverseAssets = await ethers.getContractFactory('MetaverseAssets');
    metaverseAssets = await MetaverseAssets.deploy();
    await metaverseAssets.deployed();
  });

  describe('Deployment', function () {
    it('Should set the right owner', async function () {
      expect(await metaverseAssets.owner()).to.equal(owner.address);
    });

    it('Should have correct name and symbol', async function () {
      expect(await metaverseAssets.name()).to.equal('MetaverseAssets');
      expect(await metaverseAssets.symbol()).to.equal('MVA');
    });

    it('Should start with zero assets', async function () {
      expect(await metaverseAssets.getTotalByType(AssetType.LAND)).to.equal(0);
    });
  });

  describe('Asset Minting', function () {
    const assetData = {
      type: AssetType.LAND,
      name: 'Virtual Land #1',
      description: 'A beautiful piece of virtual land',
      metadataHash: 'QmTestMetadataHash',
      rarity: 85,
      value: ethers.utils.parseEther('1.0'),
      isTradeable: true,
    };

    it('Should mint asset successfully', async function () {
      await expect(
        metaverseAssets.mintAsset(
          user1.address,
          assetData.type,
          assetData.name,
          assetData.description,
          assetData.metadataHash,
          assetData.rarity,
          assetData.value,
          assetData.isTradeable
        )
      )
        .to.emit(metaverseAssets, 'AssetMinted')
        .withArgs(1, assetData.type, user1.address, assetData.name);

      expect(await metaverseAssets.ownerOf(1)).to.equal(user1.address);
      expect(await metaverseAssets.getTotalByType(AssetType.LAND)).to.equal(1);

      const asset = await metaverseAssets.getAsset(1);
      expect(asset.tokenId).to.equal(1);
      expect(asset.assetType).to.equal(assetData.type);
      expect(asset.creator).to.equal(user1.address);
      expect(asset.name).to.equal(assetData.name);
      expect(asset.rarity).to.equal(assetData.rarity);
      expect(asset.value).to.equal(assetData.value);
      expect(asset.isTradeable).to.equal(assetData.isTradeable);
    });

    it('Should fail to mint with empty name', async function () {
      await expect(
        metaverseAssets.mintAsset(
          user1.address,
          AssetType.LAND,
          '',
          'description',
          'metadataHash',
          50,
          ethers.utils.parseEther('1.0'),
          true
        )
      ).to.be.revertedWith('Name cannot be empty');
    });

    it('Should fail to mint with invalid rarity', async function () {
      await expect(
        metaverseAssets.mintAsset(
          user1.address,
          AssetType.LAND,
          'Test Asset',
          'description',
          'metadataHash',
          101, // Invalid rarity
          ethers.utils.parseEther('1.0'),
          true
        )
      ).to.be.revertedWith('Rarity must be between 1 and 100');
    });

    it('Should only allow owner to mint', async function () {
      await expect(
        metaverseAssets.connect(user1).mintAsset(
          user1.address,
          AssetType.LAND,
          'Test Asset',
          'description',
          'metadataHash',
          50,
          ethers.utils.parseEther('1.0'),
          true
        )
      ).to.be.revertedWith('Ownable: caller is not the owner');
    });
  });

  describe('Asset Types', function () {
    it('Should mint different asset types correctly', async function () {
      const assetTypes = [
        { type: AssetType.LAND, name: 'Land #1' },
        { type: AssetType.BUILDING, name: 'Building #1' },
        { type: AssetType.AVATAR, name: 'Avatar #1' },
        { type: AssetType.ITEM, name: 'Item #1' },
        { type: AssetType.WEAPON, name: 'Weapon #1' },
        { type: AssetType.VEHICLE, name: 'Vehicle #1' },
        { type: AssetType.DECORATION, name: 'Decoration #1' },
      ];

      for (let i = 0; i < assetTypes.length; i++) {
        const { type, name } = assetTypes[i];
        
        await metaverseAssets.mintAsset(
          user1.address,
          type,
          name,
          `Description for ${name}`,
          `QmMetadata${i}`,
          50,
          ethers.utils.parseEther('0.1'),
          true
        );

        expect(await metaverseAssets.getTotalByType(type)).to.equal(1);
      }

      // Check total count
      expect(await metaverseAssets.getTotalByType(AssetType.LAND)).to.equal(1);
      expect(await metaverseAssets.getTotalByType(AssetType.BUILDING)).to.equal(1);
      expect(await metaverseAssets.getTotalByType(AssetType.AVATAR)).to.equal(1);
    });
  });

  describe('Creator Assets', function () {
    it('Should track creator assets correctly', async function () {
      // Mint multiple assets for same creator
      await metaverseAssets.mintAsset(
        user1.address,
        AssetType.LAND,
        'Land #1',
        'Description',
        'QmMetadata1',
        50,
        ethers.utils.parseEther('1.0'),
        true
      );

      await metaverseAssets.mintAsset(
        user1.address,
        AssetType.BUILDING,
        'Building #1',
        'Description',
        'QmMetadata2',
        75,
        ethers.utils.parseEther('2.0'),
        true
      );

      const creatorAssets = await metaverseAssets.getCreatorAssets(user1.address);
      expect(creatorAssets.length).to.equal(2);
      expect(creatorAssets[0]).to.equal(1);
      expect(creatorAssets[1]).to.equal(2);
    });
  });

  describe('Token URI', function () {
    beforeEach(async function () {
      await metaverseAssets.mintAsset(
        user1.address,
        AssetType.LAND,
        'Test Asset',
        'Test Description',
        'QmTestMetadata',
        50,
        ethers.utils.parseEther('1.0'),
        true
      );
    });

    it('Should allow owner to set token URI', async function () {
      const tokenURI = 'https://api.metaverse.com/assets/1';
      await metaverseAssets.setTokenURI(1, tokenURI);
      expect(await metaverseAssets.tokenURI(1)).to.equal(tokenURI);
    });

    it('Should fail to set URI for non-existent token', async function () {
      await expect(
        metaverseAssets.setTokenURI(999, 'https://api.metaverse.com/assets/999')
      ).to.be.revertedWith('Token does not exist');
    });

    it('Should only allow owner to set token URI', async function () {
      await expect(
        metaverseAssets.connect(user1).setTokenURI(1, 'https://api.metaverse.com/assets/1')
      ).to.be.revertedWith('Ownable: caller is not the owner');
    });
  });

  describe('Transfer Restrictions', function () {
    beforeEach(async function () {
      // Mint non-tradeable asset
      await metaverseAssets.mintAsset(
        user1.address,
        AssetType.LAND,
        'Non-tradeable Asset',
        'Description',
        'QmMetadata',
        50,
        ethers.utils.parseEther('1.0'),
        false // Not tradeable
      );
    });

    it('Should prevent transfer of non-tradeable assets', async function () {
      await expect(
        metaverseAssets.connect(user1).transferFrom(user1.address, user2.address, 1)
      ).to.be.revertedWith('Asset is not tradeable');
    });

    it('Should allow transfer of tradeable assets', async function () {
      // Mint tradeable asset
      await metaverseAssets.mintAsset(
        user1.address,
        AssetType.ITEM,
        'Tradeable Asset',
        'Description',
        'QmMetadata',
        50,
        ethers.utils.parseEther('1.0'),
        true // Tradeable
      );

      await metaverseAssets.connect(user1).transferFrom(user1.address, user2.address, 2);
      expect(await metaverseAssets.ownerOf(2)).to.equal(user2.address);
    });
  });

  describe('Asset Information', function () {
    beforeEach(async function () {
      await metaverseAssets.mintAsset(
        user1.address,
        AssetType.LAND,
        'Test Land',
        'A beautiful piece of virtual land',
        'QmTestMetadata',
        85,
        ethers.utils.parseEther('5.0'),
        true
      );
    });

    it('Should return correct asset information', async function () {
      const asset = await metaverseAssets.getAsset(1);
      
      expect(asset.tokenId).to.equal(1);
      expect(asset.assetType).to.equal(AssetType.LAND);
      expect(asset.creator).to.equal(user1.address);
      expect(asset.name).to.equal('Test Land');
      expect(asset.description).to.equal('A beautiful piece of virtual land');
      expect(asset.metadataHash).to.equal('QmTestMetadata');
      expect(asset.rarity).to.equal(85);
      expect(asset.value).to.equal(ethers.utils.parseEther('5.0'));
      expect(asset.isTradeable).to.be.true;
    });

    it('Should fail to get non-existent asset', async function () {
      await expect(
        metaverseAssets.getAsset(999)
      ).to.be.revertedWith('Token does not exist');
    });
  });
});
