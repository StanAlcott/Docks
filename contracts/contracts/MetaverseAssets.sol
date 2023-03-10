// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title MetaverseAssets
 * @dev NFT contract for metaverse virtual assets including land, items, and avatars
 */
contract MetaverseAssets is ERC721, ERC721URIStorage, Ownable, ReentrancyGuard {
    using Counters for Counters.Counter;
    
    Counters.Counter private _tokenIdCounter;
    
    enum AssetType {
        LAND,
        BUILDING,
        AVATAR,
        ITEM,
        WEAPON,
        VEHICLE,
        DECORATION
    }
    
    struct Asset {
        uint256 tokenId;
        AssetType assetType;
        address creator;
        string name;
        string description;
        string metadataHash;
        uint256 rarity;
        uint256 value;
        bool isTradeable;
        uint256 createdAt;
    }
    
    mapping(uint256 => Asset) public assets;
    mapping(AssetType => uint256) public typeCount;
    mapping(address => uint256[]) public creatorAssets;
    
    event AssetMinted(
        uint256 indexed tokenId,
        AssetType indexed assetType,
        address indexed creator,
        string name
    );
    event AssetTransferred(
        uint256 indexed tokenId,
        address indexed from,
        address indexed to,
        uint256 price
    );
    
    constructor() ERC721("MetaverseAssets", "MVA") {}
    
    /**
     * @dev Mint a new metaverse asset
     * @param _to Address to mint to
     * @param _assetType Type of asset
     * @param _name Name of the asset
     * @param _description Description of the asset
     * @param _metadataHash IPFS hash for metadata
     * @param _rarity Rarity level (1-100)
     * @param _value Base value in wei
     * @param _isTradeable Whether asset can be traded
     */
    function mintAsset(
        address _to,
        AssetType _assetType,
        string memory _name,
        string memory _description,
        string memory _metadataHash,
        uint256 _rarity,
        uint256 _value,
        bool _isTradeable
    ) external onlyOwner nonReentrant returns (uint256) {
        require(bytes(_name).length > 0, "Name cannot be empty");
        require(_rarity > 0 && _rarity <= 100, "Rarity must be between 1 and 100");
        
        _tokenIdCounter.increment();
        uint256 tokenId = _tokenIdCounter.current();
        
        Asset memory newAsset = Asset({
            tokenId: tokenId,
            assetType: _assetType,
            creator: _to,
            name: _name,
            description: _description,
            metadataHash: _metadataHash,
            rarity: _rarity,
            value: _value,
            isTradeable: _isTradeable,
            createdAt: block.timestamp
        });
        
        assets[tokenId] = newAsset;
        typeCount[_assetType]++;
        creatorAssets[_to].push(tokenId);
        
        _safeMint(_to, tokenId);
        
        emit AssetMinted(tokenId, _assetType, _to, _name);
        return tokenId;
    }
    
    /**
     * @dev Set token URI for metadata
     * @param _tokenId Token ID
     * @param _uri Metadata URI
     */
    function setTokenURI(uint256 _tokenId, string memory _uri) external onlyOwner {
        require(_exists(_tokenId), "Token does not exist");
        _setTokenURI(_tokenId, _uri);
    }
    
    /**
     * @dev Get asset information
     * @param _tokenId Token ID
     * @return Asset struct
     */
    function getAsset(uint256 _tokenId) external view returns (Asset memory) {
        require(_exists(_tokenId), "Token does not exist");
        return assets[_tokenId];
    }
    
    /**
     * @dev Get assets created by address
     * @param _creator Creator address
     * @return Array of token IDs
     */
    function getCreatorAssets(address _creator) external view returns (uint256[] memory) {
        return creatorAssets[_creator];
    }
    
    /**
     * @dev Get total supply by asset type
     * @param _assetType Asset type
     * @return Total count
     */
    function getTotalByType(AssetType _assetType) external view returns (uint256) {
        return typeCount[_assetType];
    }
    
    /**
     * @dev Override transfer to handle tradeable restrictions
     */
    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 tokenId,
        uint256 batchSize
    ) internal override {
        super._beforeTokenTransfer(from, to, tokenId, batchSize);
        
        if (from != address(0) && to != address(0)) {
            require(assets[tokenId].isTradeable, "Asset is not tradeable");
        }
    }
    
    /**
     * @dev Override required by Solidity
     */
    function _burn(uint256 tokenId) internal override(ERC721, ERC721URIStorage) {
        super._burn(tokenId);
    }
    
    /**
     * @dev Override required by Solidity
     */
    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }
}
