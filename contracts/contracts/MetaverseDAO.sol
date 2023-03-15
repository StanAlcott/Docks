// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/governance/Governor.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotes.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotesQuorumFraction.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorTimelockControl.sol";
import "@openzeppelin/contracts/governance/TimelockController.sol";

/**
 * @title MetaverseToken
 * @dev ERC20 token with voting capabilities for metaverse governance
 */
contract MetaverseToken is ERC20, ERC20Votes {
    uint256 public constant INITIAL_SUPPLY = 1000000000 * 10**18; // 1 billion tokens
    
    constructor() ERC20("MetaverseToken", "MVT") ERC20Permit("MetaverseToken") {
        _mint(msg.sender, INITIAL_SUPPLY);
    }
    
    function _afterTokenTransfer(
        address from,
        address to,
        uint256 amount
    ) internal override(ERC20, ERC20Votes) {
        super._afterTokenTransfer(from, to, amount);
    }
    
    function _mint(address to, uint256 amount) internal override(ERC20, ERC20Votes) {
        super._mint(to, amount);
    }
    
    function _burn(address account, uint256 amount) internal override(ERC20, ERC20Votes) {
        super._burn(account, amount);
    }
}

/**
 * @title MetaverseDAO
 * @dev DAO governance contract for metaverse platform decisions
 */
contract MetaverseDAO is 
    Governor, 
    GovernorVotes, 
    GovernorVotesQuorumFraction, 
    GovernorTimelockControl 
{
    uint256 public constant VOTING_DELAY = 1; // 1 block
    uint256 public constant VOTING_PERIOD = 45818; // ~1 week
    uint256 public constant PROPOSAL_THRESHOLD = 1000000 * 10**18; // 1M tokens
    
    enum ProposalType {
        PLATFORM_UPGRADE,
        FEE_CHANGE,
        NEW_FEATURE,
        TREASURY_ALLOCATION,
        COMMUNITY_GRANT
    }
    
    struct ProposalDetails {
        ProposalType proposalType;
        string description;
        uint256 amount;
        address recipient;
        bool executed;
    }
    
    mapping(uint256 => ProposalDetails) public proposalDetails;
    
    event ProposalCreatedWithDetails(
        uint256 indexed proposalId,
        ProposalType indexed proposalType,
        string description,
        uint256 amount,
        address recipient
    );
    
    constructor(
        MetaverseToken _token,
        TimelockController _timelock
    )
        Governor("MetaverseDAO")
        GovernorVotes(_token)
        GovernorVotesQuorumFraction(4) // 4% quorum
        GovernorTimelockControl(_timelock)
    {}
    
    function votingDelay() public pure override returns (uint256) {
        return VOTING_DELAY;
    }
    
    function votingPeriod() public pure override returns (uint256) {
        return VOTING_PERIOD;
    }
    
    function proposalThreshold() public pure override returns (uint256) {
        return PROPOSAL_THRESHOLD;
    }
    
    /**
     * @dev Create a new governance proposal with detailed information
     * @param _targets Target addresses for calls
     * @param _values ETH values for calls
     * @param _calldatas Calldata for calls
     * @param _description Description of proposal
     * @param _proposalType Type of proposal
     * @param _amount Amount involved (if applicable)
     * @param _recipient Recipient address (if applicable)
     */
    function proposeWithDetails(
        address[] memory _targets,
        uint256[] memory _values,
        bytes[] memory _calldatas,
        string memory _description,
        ProposalType _proposalType,
        uint256 _amount,
        address _recipient
    ) external returns (uint256) {
        uint256 proposalId = propose(_targets, _values, _calldatas, _description);
        
        proposalDetails[proposalId] = ProposalDetails({
            proposalType: _proposalType,
            description: _description,
            amount: _amount,
            recipient: _recipient,
            executed: false
        });
        
        emit ProposalCreatedWithDetails(
            proposalId,
            _proposalType,
            _description,
            _amount,
            _recipient
        );
        
        return proposalId;
    }
    
    /**
     * @dev Execute a successful proposal
     * @param _proposalId Proposal ID to execute
     */
    function execute(
        uint256 _proposalId,
        address[] memory _targets,
        uint256[] memory _values,
        bytes[] memory _calldatas,
        bytes32 _descriptionHash
    ) public payable override {
        super.execute(_proposalId, _targets, _values, _calldatas, _descriptionHash);
        proposalDetails[_proposalId].executed = true;
    }
    
    /**
     * @dev Get proposal details
     * @param _proposalId Proposal ID
     * @return ProposalDetails struct
     */
    function getProposalDetails(uint256 _proposalId) external view returns (ProposalDetails memory) {
        return proposalDetails[_proposalId];
    }
    
    /**
     * @dev Check if user has enough tokens to create proposal
     * @param _account Account to check
     * @return True if account can propose
     */
    function canPropose(address _account) external view returns (bool) {
        return balanceOf(_account) >= proposalThreshold();
    }
    
    /**
     * @dev Get voting power for account at specific block
     * @param _account Account to check
     * @param _blockNumber Block number
     * @return Voting power
     */
    function getVotesAt(address _account, uint256 _blockNumber) external view returns (uint256) {
        return getVotes(_account, _blockNumber);
    }
    
    /**
     * @dev Get current voting power for account
     * @param _account Account to check
     * @return Current voting power
     */
    function getCurrentVotes(address _account) external view returns (uint256) {
        return getVotes(_account, block.number - 1);
    }
    
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(Governor, GovernorTimelockControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
