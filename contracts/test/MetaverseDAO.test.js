const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('MetaverseDAO', function () {
  let metaverseToken;
  let metaverseDAO;
  let timelockController;
  let owner;
  let user1;
  let user2;
  let user3;
  let user4;

  beforeEach(async function () {
    [owner, user1, user2, user3, user4] = await ethers.getSigners();

    // Deploy MetaverseToken
    const MetaverseToken = await ethers.getContractFactory('MetaverseToken');
    metaverseToken = await MetaverseToken.deploy();
    await metaverseToken.deployed();

    // Deploy TimelockController
    const TimelockController = await ethers.getContractFactory('TimelockController');
    timelockController = await TimelockController.deploy(
      86400, // minDelay: 1 day
      [owner.address], // proposers
      [owner.address], // executors
      owner.address // admin
    );
    await timelockController.deployed();

    // Deploy MetaverseDAO
    const MetaverseDAO = await ethers.getContractFactory('MetaverseDAO');
    metaverseDAO = await MetaverseDAO.deploy(metaverseToken.address, timelockController.address);
    await metaverseDAO.deployed();

    // Grant DAO proposer and executor roles
    const PROPOSER_ROLE = await timelockController.PROPOSER_ROLE();
    const EXECUTOR_ROLE = await timelockController.EXECUTOR_ROLE();

    await timelockController.grantRole(PROPOSER_ROLE, metaverseDAO.address);
    await timelockController.grantRole(EXECUTOR_ROLE, metaverseDAO.address);

    // Distribute tokens to users for testing
    const tokenAmount = ethers.utils.parseEther('1000000'); // 1M tokens each
    
    await metaverseToken.transfer(user1.address, tokenAmount);
    await metaverseToken.transfer(user2.address, tokenAmount);
    await metaverseToken.transfer(user3.address, tokenAmount);
    await metaverseToken.transfer(user4.address, tokenAmount);

    // Delegate voting power
    await metaverseToken.connect(user1).delegate(user1.address);
    await metaverseToken.connect(user2).delegate(user2.address);
    await metaverseToken.connect(user3).delegate(user3.address);
    await metaverseToken.connect(user4).delegate(user4.address);
  });

  describe('Deployment', function () {
    it('Should set the right token and timelock', async function () {
      expect(await metaverseDAO.token()).to.equal(metaverseToken.address);
      expect(await metaverseDAO.timelock()).to.equal(timelockController.address);
    });

    it('Should have correct voting parameters', async function () {
      expect(await metaverseDAO.votingDelay()).to.equal(1);
      expect(await metaverseDAO.votingPeriod()).to.equal(45818);
      expect(await metaverseDAO.proposalThreshold()).to.equal(ethers.utils.parseEther('1000000'));
    });

    it('Should have correct quorum fraction', async function () {
      expect(await metaverseDAO.quorumNumerator()).to.equal(4); // 4%
    });
  });

  describe('Proposal Creation', function () {
    it('Should create proposal with sufficient voting power', async function () {
      const targets = [metaverseToken.address];
      const values = [0];
      const calldatas = ['0x'];
      const description = 'Test proposal to update token parameters';
      const proposalType = 0; // PLATFORM_UPGRADE
      const amount = ethers.utils.parseEther('1000');
      const recipient = user2.address;

      await expect(
        metaverseDAO.connect(user1).proposeWithDetails(
          targets,
          values,
          calldatas,
          description,
          proposalType,
          amount,
          recipient
        )
      )
        .to.emit(metaverseDAO, 'ProposalCreated');

      const proposalCount = await metaverseDAO.proposalCount();
      expect(proposalCount).to.equal(1);

      const proposal = await metaverseDAO.proposals(1);
      expect(proposal.proposer).to.equal(user1.address);
      expect(proposal.description).to.equal(description);

      const proposalDetails = await metaverseDAO.getProposalDetails(1);
      expect(proposalDetails.proposalType).to.equal(proposalType);
      expect(proposalDetails.amount).to.equal(amount);
      expect(proposalDetails.recipient).to.equal(recipient);
    });

    it('Should fail to create proposal with insufficient voting power', async function () {
      // Create user with insufficient tokens
      const insufficientUser = user4;
      
      const targets = [metaverseToken.address];
      const values = [0];
      const calldatas = ['0x'];
      const description = 'Test proposal';

      await expect(
        metaverseDAO.connect(insufficientUser).proposeWithDetails(
          targets,
          values,
          calldatas,
          description,
          0,
          0,
          ethers.constants.AddressZero
        )
      ).to.be.revertedWith('Governor: proposer votes below proposal threshold');
    });

    it('Should emit ProposalCreatedWithDetails event', async function () {
      const targets = [metaverseToken.address];
      const values = [0];
      const calldatas = ['0x'];
      const description = 'Test proposal with details';
      const proposalType = 1; // FEE_CHANGE
      const amount = ethers.utils.parseEther('500');
      const recipient = user3.address;

      await expect(
        metaverseDAO.connect(user1).proposeWithDetails(
          targets,
          values,
          calldatas,
          description,
          proposalType,
          amount,
          recipient
        )
      )
        .to.emit(metaverseDAO, 'ProposalCreatedWithDetails')
        .withArgs(1, proposalType, description, amount, recipient);
    });
  });

  describe('Voting', function () {
    let proposalId;

    beforeEach(async function () {
      // Create a proposal
      const targets = [metaverseToken.address];
      const values = [0];
      const calldatas = ['0x'];
      const description = 'Test voting proposal';

      await metaverseDAO.connect(user1).proposeWithDetails(
        targets,
        values,
        calldatas,
        description,
        0,
        0,
        ethers.constants.AddressZero
      );

      proposalId = 1;
    });

    it('Should allow voting with sufficient voting power', async function () {
      const support = true; // For
      const reason = 'This proposal benefits the community';

      await expect(
        metaverseDAO.connect(user2).castVoteWithReason(proposalId, support, reason)
      )
        .to.emit(metaverseDAO, 'VoteCast')
        .withArgs(user2.address, proposalId, support, await metaverseToken.getVotes(user2.address), reason);

      const voteWeight = await metaverseDAO.getVotes(user2.address, await metaverseDAO.proposalSnapshot(proposalId));
      expect(voteWeight).to.equal(ethers.utils.parseEther('1000000'));
    });

    it('Should fail to vote without voting power', async function () {
      // Create user without delegated voting power
      const noVoteUser = user4;
      
      await expect(
        metaverseDAO.connect(noVoteUser).castVoteWithReason(proposalId, true, '')
      ).to.be.revertedWith('Governor: voting is closed');
    });

    it('Should track vote counts correctly', async function () {
      // Vote for
      await metaverseDAO.connect(user1).castVote(proposalId, 1);
      await metaverseDAO.connect(user2).castVote(proposalId, 1);

      // Vote against
      await metaverseDAO.connect(user3).castVote(proposalId, 0);

      const proposal = await metaverseDAO.proposals(proposalId);
      expect(proposal.forVotes).to.equal(ethers.utils.parseEther('2000000'));
      expect(proposal.againstVotes).to.equal(ethers.utils.parseEther('1000000'));
    });

    it('Should prevent double voting', async function () {
      await metaverseDAO.connect(user1).castVote(proposalId, 1);

      await expect(
        metaverseDAO.connect(user1).castVote(proposalId, 0)
      ).to.be.revertedWith('Governor: already voted');
    });
  });

  describe('Proposal Execution', function () {
    let proposalId;

    beforeEach(async function () {
      // Create a proposal that transfers tokens
      const targets = [metaverseToken.address];
      const values = [0];
      const calldatas = [
        metaverseToken.interface.encodeFunctionData('transfer', [
          user3.address,
          ethers.utils.parseEther('1000')
        ])
      ];
      const description = 'Transfer tokens proposal';

      await metaverseDAO.connect(user1).proposeWithDetails(
        targets,
        values,
        calldatas,
        description,
        3, // TREASURY_ALLOCATION
        ethers.utils.parseEther('1000'),
        user3.address
      );

      proposalId = 1;

      // Vote for the proposal
      await metaverseDAO.connect(user1).castVote(proposalId, 1);
      await metaverseDAO.connect(user2).castVote(proposalId, 1);
      await metaverseDAO.connect(user3).castVote(proposalId, 1);
      await metaverseDAO.connect(user4).castVote(proposalId, 1);

      // Fast forward to end voting period
      await ethers.provider.send('evm_increaseTime', [45818 + 1]);
      await ethers.provider.send('evm_mine');
    });

    it('Should execute successful proposal after timelock delay', async function () {
      // Fast forward past timelock delay
      await ethers.provider.send('evm_increaseTime', [86400 + 1]);
      await ethers.provider.send('evm_mine');

      const initialBalance = await metaverseToken.balanceOf(user3.address);

      await expect(
        metaverseDAO.connect(owner).execute(
          proposalId,
          [metaverseToken.address],
          [0],
          calldatas,
          ethers.utils.keccak256(ethers.utils.toUtf8Bytes(description))
        )
      )
        .to.emit(metaverseDAO, 'ProposalExecuted')
        .withArgs(proposalId);

      const finalBalance = await metaverseToken.balanceOf(user3.address);
      expect(finalBalance).to.equal(initialBalance.add(ethers.utils.parseEther('1000')));
    });

    it('Should fail to execute before timelock delay', async function () {
      await expect(
        metaverseDAO.connect(owner).execute(
          proposalId,
          [metaverseToken.address],
          [0],
          calldatas,
          ethers.utils.keccak256(ethers.utils.toUtf8Bytes(description))
        )
      ).to.be.revertedWith('TimelockController: operation is not ready');
    });
  });

  describe('Voting Power', function () {
    it('Should return correct voting power for user', async function () {
      const votingPower = await metaverseDAO.getVotes(user1.address, await ethers.provider.getBlockNumber());
      expect(votingPower).to.equal(ethers.utils.parseEther('1000000'));
    });

    it('Should return zero voting power for non-delegated user', async function () {
      // Create user without delegation
      const [newUser] = await ethers.signers();
      await metaverseToken.transfer(newUser.address, ethers.utils.parseEther('1000000'));

      const votingPower = await metaverseDAO.getVotes(newUser.address, await ethers.provider.getBlockNumber());
      expect(votingPower).to.equal(0);
    });

    it('Should allow delegation of voting power', async function () {
      const [delegator, delegatee] = await ethers.signers();
      await metaverseToken.transfer(delegator.address, ethers.utils.parseEther('500000'));

      // Delegate to another user
      await metaverseToken.connect(delegator).delegate(delegatee.address);

      const delegateeVotes = await metaverseDAO.getVotes(delegatee.address, await ethers.provider.getBlockNumber());
      expect(delegateeVotes).to.equal(ethers.utils.parseEther('500000'));
    });
  });

  describe('Proposal States', function () {
    let proposalId;

    beforeEach(async function () {
      const targets = [metaverseToken.address];
      const values = [0];
      const calldatas = ['0x'];
      const description = 'Test proposal states';

      await metaverseDAO.connect(user1).proposeWithDetails(
        targets,
        values,
        calldatas,
        description,
        0,
        0,
        ethers.constants.AddressZero
      );

      proposalId = 1;
    });

    it('Should start in Pending state', async function () {
      const state = await metaverseDAO.state(proposalId);
      expect(state).to.equal(0); // Pending
    });

    it('Should move to Active state after voting delay', async function () {
      await ethers.provider.send('evm_increaseTime', [2]);
      await ethers.provider.send('evm_mine');

      const state = await metaverseDAO.state(proposalId);
      expect(state).to.equal(1); // Active
    });

    it('Should move to Defeated state if quorum not met', async function () {
      await ethers.provider.send('evm_increaseTime', [45818 + 2]);
      await ethers.provider.send('evm_mine');

      const state = await metaverseDAO.state(proposalId);
      expect(state).to.equal(3); // Defeated
    });

    it('Should move to Succeeded state if passed', async function () {
      // Vote for the proposal
      await metaverseDAO.connect(user1).castVote(proposalId, 1);
      await metaverseDAO.connect(user2).castVote(proposalId, 1);
      await metaverseDAO.connect(user3).castVote(proposalId, 1);
      await metaverseDAO.connect(user4).castVote(proposalId, 1);

      await ethers.provider.send('evm_increaseTime', [45818 + 2]);
      await ethers.provider.send('evm_mine');

      const state = await metaverseDAO.state(proposalId);
      expect(state).to.equal(4); // Succeeded
    });
  });

  describe('Quorum Requirements', function () {
    it('Should require minimum quorum for proposal success', async function () {
      const targets = [metaverseToken.address];
      const values = [0];
      const calldatas = ['0x'];
      const description = 'Test quorum proposal';

      await metaverseDAO.connect(user1).proposeWithDetails(
        targets,
        values,
        calldatas,
        description,
        0,
        0,
        ethers.constants.AddressZero
      );

      const proposalId = 1;

      // Vote with insufficient quorum
      await metaverseDAO.connect(user1).castVote(proposalId, 1);

      await ethers.provider.send('evm_increaseTime', [45818 + 2]);
      await ethers.provider.send('evm_mine');

      const state = await metaverseDAO.state(proposalId);
      expect(state).to.equal(3); // Defeated due to insufficient quorum
    });
  });
});
