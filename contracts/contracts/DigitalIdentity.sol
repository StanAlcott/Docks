// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title DigitalIdentity
 * @dev Manages decentralized digital identities for metaverse users
 */
contract DigitalIdentity is Ownable, ReentrancyGuard {
    using Counters for Counters.Counter;
    
    Counters.Counter private _identityCounter;
    
    struct Identity {
        uint256 id;
        address owner;
        string username;
        string avatarHash;
        string metadataHash;
        bool isActive;
        uint256 createdAt;
        uint256 lastUpdated;
    }
    
    mapping(uint256 => Identity) public identities;
    mapping(address => uint256) public addressToIdentity;
    mapping(string => bool) public usernameExists;
    
    event IdentityCreated(uint256 indexed identityId, address indexed owner, string username);
    event IdentityUpdated(uint256 indexed identityId, address indexed owner);
    event IdentityDeactivated(uint256 indexed identityId, address indexed owner);
    
    constructor() {}
    
    /**
     * @dev Create a new digital identity
     * @param _username Unique username for the identity
     * @param _avatarHash IPFS hash for avatar image
     * @param _metadataHash IPFS hash for additional metadata
     */
    function createIdentity(
        string memory _username,
        string memory _avatarHash,
        string memory _metadataHash
    ) external nonReentrant returns (uint256) {
        require(bytes(_username).length > 0, "Username cannot be empty");
        require(!usernameExists[_username], "Username already exists");
        require(addressToIdentity[msg.sender] == 0, "Address already has an identity");
        
        _identityCounter.increment();
        uint256 newIdentityId = _identityCounter.current();
        
        Identity memory newIdentity = Identity({
            id: newIdentityId,
            owner: msg.sender,
            username: _username,
            avatarHash: _avatarHash,
            metadataHash: _metadataHash,
            isActive: true,
            createdAt: block.timestamp,
            lastUpdated: block.timestamp
        });
        
        identities[newIdentityId] = newIdentity;
        addressToIdentity[msg.sender] = newIdentityId;
        usernameExists[_username] = true;
        
        emit IdentityCreated(newIdentityId, msg.sender, _username);
        return newIdentityId;
    }
    
    /**
     * @dev Update identity information
     * @param _avatarHash New IPFS hash for avatar
     * @param _metadataHash New IPFS hash for metadata
     */
    function updateIdentity(
        string memory _avatarHash,
        string memory _metadataHash
    ) external {
        uint256 identityId = addressToIdentity[msg.sender];
        require(identityId > 0, "Identity does not exist");
        require(identities[identityId].isActive, "Identity is not active");
        
        identities[identityId].avatarHash = _avatarHash;
        identities[identityId].metadataHash = _metadataHash;
        identities[identityId].lastUpdated = block.timestamp;
        
        emit IdentityUpdated(identityId, msg.sender);
    }
    
    /**
     * @dev Deactivate an identity
     */
    function deactivateIdentity() external {
        uint256 identityId = addressToIdentity[msg.sender];
        require(identityId > 0, "Identity does not exist");
        require(identities[identityId].isActive, "Identity is already inactive");
        
        identities[identityId].isActive = false;
        
        emit IdentityDeactivated(identityId, msg.sender);
    }
    
    /**
     * @dev Get identity by address
     * @param _address Address to look up
     * @return Identity struct
     */
    function getIdentityByAddress(address _address) external view returns (Identity memory) {
        uint256 identityId = addressToIdentity[_address];
        require(identityId > 0, "Identity does not exist");
        return identities[identityId];
    }
    
    /**
     * @dev Get total number of identities
     * @return Total count
     */
    function getTotalIdentities() external view returns (uint256) {
        return _identityCounter.current();
    }
    
    /**
     * @dev Check if address has an active identity
     * @param _address Address to check
     * @return True if active identity exists
     */
    function hasActiveIdentity(address _address) external view returns (bool) {
        uint256 identityId = addressToIdentity[_address];
        return identityId > 0 && identities[identityId].isActive;
    }
}
