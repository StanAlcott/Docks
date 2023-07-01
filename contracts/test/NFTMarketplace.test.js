const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('NFTMarketplace', function () {
  let marketplace;
  let metaverseAssets;
  let owner;
  let user1;
  let user2;
  let user3;

  beforeEach(async function () {
    [owner, user1, user2, user3] = await ethers.getSigners();

    // Deploy MetaverseAssets contract first
    const MetaverseAssets = await ethers.getContractFactory('MetaverseAssets');
    metaverseAssets = await MetaverseAssets.deploy();
    await metaverseAssets.deployed();

    // Deploy NFTMarketplace contract
    const NFTMarketplace = await ethers.getContractFactory('NFTMarketplace');
    marketplace = await NFTMarketplace.deploy();
    await marketplace.deployed();

    // Mint a test asset
    await metaverseAssets.mintAsset(
      user1.address,
      0, // LAND type
      'Test Land',
      'A test piece of virtual land',
      'QmTestMetadata',
      50,
      ethers.utils.parseEther('1.0'),
      true
    );

    // Approve marketplace to transfer the asset
    await metaverseAssets.connect(user1).approve(marketplace.address, 1);
  });

  describe('Deployment', function () {
    it('Should set the right owner', async function () {
      expect(await marketplace.owner()).to.equal(owner.address);
    });

    it('Should start with zero items', async function () {
      expect(await marketplace._itemCounter()).to.equal(0);
    });
  });

  describe('Listing Items', function () {
    it('Should list item for sale successfully', async function () {
      const price = ethers.utils.parseEther('2.0');

      await expect(
        marketplace.connect(user1).listItem(metaverseAssets.address, 1, price)
      )
        .to.emit(marketplace, 'ItemListed')
        .withArgs(1, metaverseAssets.address, 1, user1.address, price);

      const item = await marketplace.getMarketItem(1);
      expect(item.itemId).to.equal(1);
      expect(item.nftContract).to.equal(metaverseAssets.address);
      expect(item.tokenId).to.equal(1);
      expect(item.seller).to.equal(user1.address);
      expect(item.price).to.equal(price);
      expect(item.isActive).to.be.true;
    });

    it('Should fail to list item with zero price', async function () {
      await expect(
        marketplace.connect(user1).listItem(metaverseAssets.address, 1, 0)
      ).to.be.revertedWith('Price must be greater than 0');
    });

    it('Should fail to list item not owned by caller', async function () {
      await expect(
        marketplace.connect(user2).listItem(metaverseAssets.address, 1, ethers.utils.parseEther('1.0'))
      ).to.be.revertedWith('Not the owner');
    });

    it('Should fail to list item without approval', async function () {
      // Mint another asset without approval
      await metaverseAssets.mintAsset(
        user1.address,
        1, // BUILDING type
        'Test Building',
        'A test building',
        'QmTestMetadata2',
        50,
        ethers.utils.parseEther('1.0'),
        true
      );

      await expect(
        marketplace.connect(user1).listItem(metaverseAssets.address, 2, ethers.utils.parseEther('1.0'))
      ).to.be.revertedWith('Contract not approved');
    });
  });

  describe('Buying Items', function () {
    beforeEach(async function () {
      const price = ethers.utils.parseEther('2.0');
      await marketplace.connect(user1).listItem(metaverseAssets.address, 1, price);
    });

    it('Should buy item successfully', async function () {
      const itemPrice = ethers.utils.parseEther('2.0');

      await expect(
        marketplace.connect(user2).buyItem(1, { value: itemPrice })
      )
        .to.emit(marketplace, 'ItemSold')
        .withArgs(1, metaverseAssets.address, 1, user2.address, itemPrice);

      // Check item is no longer active
      const item = await marketplace.getMarketItem(1);
      expect(item.isActive).to.be.false;
      expect(item.buyer).to.equal(user2.address);

      // Check NFT ownership changed
      expect(await metaverseAssets.ownerOf(1)).to.equal(user2.address);
    });

    it('Should fail to buy with insufficient payment', async function () {
      const insufficientPrice = ethers.utils.parseEther('1.0');

      await expect(
        marketplace.connect(user2).buyItem(1, { value: insufficientPrice })
      ).to.be.revertedWith('Insufficient payment');
    });

    it('Should fail to buy own item', async function () {
      const itemPrice = ethers.utils.parseEther('2.0');

      await expect(
        marketplace.connect(user1).buyItem(1, { value: itemPrice })
      ).to.be.revertedWith('Cannot buy own item');
    });

    it('Should fail to buy inactive item', async function () {
      // Cancel the item first
      await marketplace.connect(user1).cancelItem(1);

      await expect(
        marketplace.connect(user2).buyItem(1, { value: ethers.utils.parseEther('2.0') })
      ).to.be.revertedWith('Item not active');
    });
  });

  describe('Canceling Items', function () {
    beforeEach(async function () {
      const price = ethers.utils.parseEther('2.0');
      await marketplace.connect(user1).listItem(metaverseAssets.address, 1, price);
    });

    it('Should cancel item successfully', async function () {
      await expect(
        marketplace.connect(user1).cancelItem(1)
      )
        .to.emit(marketplace, 'ItemCancelled')
        .withArgs(1, metaverseAssets.address, 1);

      const item = await marketplace.getMarketItem(1);
      expect(item.isActive).to.be.false;
    });

    it('Should fail to cancel item not owned by caller', async function () {
      await expect(
        marketplace.connect(user2).cancelItem(1)
      ).to.be.revertedWith('Not the seller');
    });

    it('Should fail to cancel inactive item', async function () {
      await marketplace.connect(user1).cancelItem(1);

      await expect(
        marketplace.connect(user1).cancelItem(1)
      ).to.be.revertedWith('Item not active');
    });
  });

  describe('Auctions', function () {
    beforeEach(async function () {
      // Mint another asset for auction testing
      await metaverseAssets.mintAsset(
        user1.address,
        0, // LAND type
        'Auction Land',
        'Land for auction',
        'QmTestMetadata3',
        75,
        ethers.utils.parseEther('1.0'),
        true
      );

      await metaverseAssets.connect(user1).approve(marketplace.address, 2);
    });

    it('Should create auction successfully', async function () {
      const startingBid = ethers.utils.parseEther('1.0');
      const duration = 86400; // 1 day

      await expect(
        marketplace.connect(user1).createAuction(
          metaverseAssets.address,
          2,
          startingBid,
          duration
        )
      )
        .to.emit(marketplace, 'AuctionCreated')
        .withArgs(1001, metaverseAssets.address, 2, await ethers.provider.getBlockNumber() + 1, await ethers.provider.getBlockNumber() + 1 + duration);

      const auction = await marketplace.getAuction(1001);
      expect(auction.auctionId).to.equal(1001);
      expect(auction.nftContract).to.equal(metaverseAssets.address);
      expect(auction.tokenId).to.equal(2);
      expect(auction.seller).to.equal(user1.address);
      expect(auction.startPrice).to.equal(startingBid);
      expect(auction.isActive).to.be.true;
    });

    it('Should place bid successfully', async function () {
      const startingBid = ethers.utils.parseEther('1.0');
      const duration = 86400;
      const bidAmount = ethers.utils.parseEther('1.5');

      await marketplace.connect(user1).createAuction(
        metaverseAssets.address,
        2,
        startingBid,
        duration
      );

      await expect(
        marketplace.connect(user2).placeBid(1001, { value: bidAmount })
      )
        .to.emit(marketplace, 'BidPlaced')
        .withArgs(1001, user2.address, bidAmount);

      const auction = await marketplace.getAuction(1001);
      expect(auction.highestBidder).to.equal(user2.address);
      expect(auction.highestBid).to.equal(bidAmount);
    });

    it('Should fail to place bid lower than current highest bid', async function () {
      const startingBid = ethers.utils.parseEther('1.0');
      const duration = 86400;

      await marketplace.connect(user1).createAuction(
        metaverseAssets.address,
        2,
        startingBid,
        duration
      );

      // Place first bid
      await marketplace.connect(user2).placeBid(1001, { value: ethers.utils.parseEther('1.5') });

      // Try to place lower bid
      await expect(
        marketplace.connect(user3).placeBid(1001, { value: ethers.utils.parseEther('1.2') })
      ).to.be.revertedWith('Bid too low');
    });

    it('Should fail to bid on own auction', async function () {
      const startingBid = ethers.utils.parseEther('1.0');
      const duration = 86400;

      await marketplace.connect(user1).createAuction(
        metaverseAssets.address,
        2,
        startingBid,
        duration
      );

      await expect(
        marketplace.connect(user1).placeBid(1001, { value: ethers.utils.parseEther('2.0') })
      ).to.be.revertedWith('Cannot bid on own auction');
    });

    it('Should end auction and transfer NFT to winner', async function () {
      const startingBid = ethers.utils.parseEther('1.0');
      const duration = 86400;
      const winningBid = ethers.utils.parseEther('2.0');

      await marketplace.connect(user1).createAuction(
        metaverseAssets.address,
        2,
        startingBid,
        duration
      );

      await marketplace.connect(user2).placeBid(1001, { value: winningBid });

      // Fast forward time to end auction
      await ethers.provider.send('evm_increaseTime', [duration + 1]);
      await ethers.provider.send('evm_mine');

      await expect(
        marketplace.connect(owner).endAuction(1001)
      )
        .to.emit(marketplace, 'AuctionEnded')
        .withArgs(1001, user2.address, winningBid);

      // Check NFT ownership
      expect(await metaverseAssets.ownerOf(2)).to.equal(user2.address);

      // Check auction is no longer active
      const auction = await marketplace.getAuction(1001);
      expect(auction.isActive).to.be.false;
    });
  });

  describe('Withdrawals', function () {
    it('Should allow users to withdraw pending returns', async function () {
      const price = ethers.utils.parseEther('2.0');
      
      // List and buy item
      await marketplace.connect(user1).listItem(metaverseAssets.address, 1, price);
      await marketplace.connect(user2).buyItem(1, { value: price });

      // Check pending returns
      const pendingReturns = await marketplace.pendingReturns(user1.address);
      expect(pendingReturns).to.be.gt(0);

      // Withdraw
      const initialBalance = await user1.getBalance();
      await marketplace.connect(user1).withdraw();
      const finalBalance = await user1.getBalance();

      expect(finalBalance).to.be.gt(initialBalance);
      expect(await marketplace.pendingReturns(user1.address)).to.equal(0);
    });
  });
});
