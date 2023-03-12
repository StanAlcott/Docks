// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./MetaverseAssets.sol";

/**
 * @title NFTMarketplace
 * @dev Marketplace for trading metaverse NFT assets
 */
contract NFTMarketplace is ReentrancyGuard, Ownable {
    using Counters for Counters.Counter;
    Counters.Counter private _itemCounter;
    
    struct MarketItem {
        uint256 itemId;
        address nftContract;
        uint256 tokenId;
        address seller;
        address buyer;
        uint256 price;
        bool isActive;
        uint256 createdAt;
        uint256 soldAt;
    }
    
    struct Auction {
        uint256 auctionId;
        address nftContract;
        uint256 tokenId;
        address seller;
        address highestBidder;
        uint256 highestBid;
        uint256 startTime;
        uint256 endTime;
        bool isActive;
    }
    
    mapping(uint256 => MarketItem) public marketItems;
    mapping(uint256 => Auction) public auctions;
    mapping(address => uint256) public pendingReturns;
    
    uint256 public constant FEE_PERCENTAGE = 250; // 2.5%
    uint256 public constant ROYALTY_PERCENTAGE = 100; // 1%
    
    event ItemListed(
        uint256 indexed itemId,
        address indexed nftContract,
        uint256 indexed tokenId,
        address seller,
        uint256 price
    );
    
    event ItemSold(
        uint256 indexed itemId,
        address indexed nftContract,
        uint256 indexed tokenId,
        address buyer,
        uint256 price
    );
    
    event ItemCancelled(
        uint256 indexed itemId,
        address indexed nftContract,
        uint256 indexed tokenId
    );
    
    event AuctionCreated(
        uint256 indexed auctionId,
        address indexed nftContract,
        uint256 indexed tokenId,
        uint256 startTime,
        uint256 endTime
    );
    
    event BidPlaced(
        uint256 indexed auctionId,
        address indexed bidder,
        uint256 amount
    );
    
    event AuctionEnded(
        uint256 indexed auctionId,
        address indexed winner,
        uint256 winningBid
    );
    
    /**
     * @dev List NFT for sale
     * @param _nftContract NFT contract address
     * @param _tokenId Token ID
     * @param _price Sale price
     */
    function listItem(
        address _nftContract,
        uint256 _tokenId,
        uint256 _price
    ) external nonReentrant returns (uint256) {
        require(_price > 0, "Price must be greater than 0");
        require(
            IERC721(_nftContract).ownerOf(_tokenId) == msg.sender,
            "Not the owner"
        );
        require(
            IERC721(_nftContract).getApproved(_tokenId) == address(this) ||
            IERC721(_nftContract).isApprovedForAll(msg.sender, address(this)),
            "Contract not approved"
        );
        
        _itemCounter.increment();
        uint256 itemId = _itemCounter.current();
        
        marketItems[itemId] = MarketItem({
            itemId: itemId,
            nftContract: _nftContract,
            tokenId: _tokenId,
            seller: msg.sender,
            buyer: address(0),
            price: _price,
            isActive: true,
            createdAt: block.timestamp,
            soldAt: 0
        });
        
        emit ItemListed(itemId, _nftContract, _tokenId, msg.sender, _price);
        return itemId;
    }
    
    /**
     * @dev Buy listed NFT
     * @param _itemId Market item ID
     */
    function buyItem(uint256 _itemId) external payable nonReentrant {
        MarketItem storage item = marketItems[_itemId];
        require(item.isActive, "Item not active");
        require(msg.value >= item.price, "Insufficient payment");
        require(msg.sender != item.seller, "Cannot buy own item");
        
        item.isActive = false;
        item.buyer = msg.sender;
        item.soldAt = block.timestamp;
        
        // Transfer NFT
        IERC721(item.nftContract).safeTransferFrom(
            item.seller,
            msg.sender,
            item.tokenId
        );
        
        // Calculate fees
        uint256 feeAmount = (item.price * FEE_PERCENTAGE) / 10000;
        uint256 sellerAmount = item.price - feeAmount;
        
        // Handle royalty if applicable
        if (item.nftContract == address(this)) {
            MetaverseAssets nft = MetaverseAssets(item.nftContract);
            address creator = nft.getAsset(item.tokenId).creator;
            if (creator != item.seller) {
                uint256 royaltyAmount = (item.price * ROYALTY_PERCENTAGE) / 10000;
                sellerAmount -= royaltyAmount;
                pendingReturns[creator] += royaltyAmount;
            }
        }
        
        // Transfer payments
        pendingReturns[item.seller] += sellerAmount;
        pendingReturns[owner()] += feeAmount;
        
        // Refund excess payment
        if (msg.value > item.price) {
            pendingReturns[msg.sender] += (msg.value - item.price);
        }
        
        emit ItemSold(
            _itemId,
            item.nftContract,
            item.tokenId,
            msg.sender,
            item.price
        );
    }
    
    /**
     * @dev Cancel listed item
     * @param _itemId Market item ID
     */
    function cancelItem(uint256 _itemId) external nonReentrant {
        MarketItem storage item = marketItems[_itemId];
        require(item.isActive, "Item not active");
        require(item.seller == msg.sender, "Not the seller");
        
        item.isActive = false;
        
        emit ItemCancelled(_itemId, item.nftContract, item.tokenId);
    }
    
    /**
     * @dev Create auction for NFT
     * @param _nftContract NFT contract address
     * @param _tokenId Token ID
     * @param _startingBid Starting bid amount
     * @param _duration Auction duration in seconds
     */
    function createAuction(
        address _nftContract,
        uint256 _tokenId,
        uint256 _startingBid,
        uint256 _duration
    ) external nonReentrant returns (uint256) {
        require(_startingBid > 0, "Starting bid must be greater than 0");
        require(_duration > 0, "Duration must be greater than 0");
        require(
            IERC721(_nftContract).ownerOf(_tokenId) == msg.sender,
            "Not the owner"
        );
        
        uint256 auctionId = _itemCounter.current() + 1000; // Offset for auctions
        
        auctions[auctionId] = Auction({
            auctionId: auctionId,
            nftContract: _nftContract,
            tokenId: _tokenId,
            seller: msg.sender,
            highestBidder: address(0),
            highestBid: _startingBid,
            startTime: block.timestamp,
            endTime: block.timestamp + _duration,
            isActive: true
        });
        
        emit AuctionCreated(
            auctionId,
            _nftContract,
            _tokenId,
            block.timestamp,
            block.timestamp + _duration
        );
        
        return auctionId;
    }
    
    /**
     * @dev Place bid on auction
     * @param _auctionId Auction ID
     */
    function placeBid(uint256 _auctionId) external payable nonReentrant {
        Auction storage auction = auctions[_auctionId];
        require(auction.isActive, "Auction not active");
        require(block.timestamp < auction.endTime, "Auction ended");
        require(msg.sender != auction.seller, "Cannot bid on own auction");
        require(msg.value > auction.highestBid, "Bid too low");
        
        // Return previous highest bid
        if (auction.highestBidder != address(0)) {
            pendingReturns[auction.highestBidder] += auction.highestBid;
        }
        
        auction.highestBidder = msg.sender;
        auction.highestBid = msg.value;
        
        emit BidPlaced(_auctionId, msg.sender, msg.value);
    }
    
    /**
     * @dev End auction and transfer NFT
     * @param _auctionId Auction ID
     */
    function endAuction(uint256 _auctionId) external nonReentrant {
        Auction storage auction = auctions[_auctionId];
        require(auction.isActive, "Auction not active");
        require(block.timestamp >= auction.endTime, "Auction not ended");
        
        auction.isActive = false;
        
        if (auction.highestBidder != address(0)) {
            // Transfer NFT to winner
            IERC721(auction.nftContract).safeTransferFrom(
                auction.seller,
                auction.highestBidder,
                auction.tokenId
            );
            
            // Calculate fees and transfer payments
            uint256 feeAmount = (auction.highestBid * FEE_PERCENTAGE) / 10000;
            uint256 sellerAmount = auction.highestBid - feeAmount;
            
            pendingReturns[auction.seller] += sellerAmount;
            pendingReturns[owner()] += feeAmount;
            
            emit AuctionEnded(_auctionId, auction.highestBidder, auction.highestBid);
        }
    }
    
    /**
     * @dev Withdraw pending returns
     */
    function withdraw() external nonReentrant {
        uint256 amount = pendingReturns[msg.sender];
        require(amount > 0, "No pending returns");
        
        pendingReturns[msg.sender] = 0;
        payable(msg.sender).transfer(amount);
    }
    
    /**
     * @dev Get market item details
     * @param _itemId Item ID
     * @return MarketItem struct
     */
    function getMarketItem(uint256 _itemId) external view returns (MarketItem memory) {
        return marketItems[_itemId];
    }
    
    /**
     * @dev Get auction details
     * @param _auctionId Auction ID
     * @return Auction struct
     */
    function getAuction(uint256 _auctionId) external view returns (Auction memory) {
        return auctions[_auctionId];
    }
}
