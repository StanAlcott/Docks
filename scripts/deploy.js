const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const util = require('util');

const execAsync = util.promisify(exec);

const deploymentConfig = {
  networks: {
    mainnet: {
      rpc: process.env.ETHEREUM_RPC_URL,
      chainId: 1,
      gasPrice: '20000000000', // 20 gwei
    },
    sepolia: {
      rpc: process.env.SEPOLIA_RPC_URL,
      chainId: 11155111,
      gasPrice: '10000000000', // 10 gwei
    },
    polygon: {
      rpc: process.env.POLYGON_RPC_URL,
      chainId: 137,
      gasPrice: '30000000000', // 30 gwei
    },
  },
  contracts: [
    'DigitalIdentity',
    'MetaverseAssets',
    'NFTMarketplace',
    'GovernanceToken',
    'MetaverseDAO'
  ]
};

async function deployContracts(network = 'sepolia') {
  console.log(`Starting deployment to ${network}...`);
  
  try {
    // Change to contracts directory
    process.chdir('./contracts');
    
    // Compile contracts
    console.log('Compiling contracts...');
    await execAsync('npm run compile');
    
    // Deploy contracts
    console.log('Deploying contracts...');
    const { stdout, stderr } = await execAsync(`npm run migrate -- --network ${network}`);
    
    console.log('Deployment output:', stdout);
    if (stderr) {
      console.error('Deployment errors:', stderr);
    }
    
    // Save deployment addresses
    await saveDeploymentAddresses(network);
    
    console.log(`✅ Deployment to ${network} completed successfully!`);
    
  } catch (error) {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  }
}

async function saveDeploymentAddresses(network) {
  const deploymentsPath = path.join(__dirname, '../deployments');
  
  if (!fs.existsSync(deploymentsPath)) {
    fs.mkdirSync(deploymentsPath, { recursive: true });
  }
  
  // Read deployment data from Truffle artifacts
  const deploymentData = {};
  
  for (const contractName of deploymentConfig.contracts) {
    try {
      const artifactPath = path.join(__dirname, '../contracts/build/contracts', `${contractName}.json`);
      const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
      
      if (artifact.networks && artifact.networks[deploymentConfig.networks[network].chainId]) {
        deploymentData[contractName] = {
          address: artifact.networks[deploymentConfig.networks[network].chainId].address,
          transactionHash: artifact.networks[deploymentConfig.networks[network].chainId].transactionHash,
        };
      }
    } catch (error) {
      console.warn(`Could not read artifact for ${contractName}:`, error.message);
    }
  }
  
  // Save to deployments file
  const deploymentFile = path.join(deploymentsPath, `${network}.json`);
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentData, null, 2));
  
  console.log(`Deployment addresses saved to ${deploymentFile}`);
}

async function verifyContracts(network = 'sepolia') {
  console.log(`Verifying contracts on ${network}...`);
  
  try {
    const deploymentsPath = path.join(__dirname, '../deployments', `${network}.json`);
    
    if (!fs.existsSync(deploymentsPath)) {
      throw new Error(`No deployment file found for ${network}`);
    }
    
    const deployments = JSON.parse(fs.readFileSync(deploymentsPath, 'utf8'));
    
    for (const [contractName, deployment] of Object.entries(deployments)) {
      console.log(`Verifying ${contractName} at ${deployment.address}...`);
      
      try {
        await execAsync(`npx truffle run verify ${contractName}@${deployment.address} --network ${network}`);
        console.log(`✅ ${contractName} verified`);
      } catch (error) {
        console.warn(`⚠️  Failed to verify ${contractName}:`, error.message);
      }
    }
    
  } catch (error) {
    console.error('❌ Verification failed:', error);
  }
}

async function generateEnvFile(network = 'sepolia') {
  console.log(`Generating environment file for ${network}...`);
  
  try {
    const deploymentsPath = path.join(__dirname, '../deployments', `${network}.json`);
    
    if (!fs.existsSync(deploymentsPath)) {
      throw new Error(`No deployment file found for ${network}`);
    }
    
    const deployments = JSON.parse(fs.readFileSync(deploymentsPath, 'utf8'));
    
    let envContent = `# Contract addresses for ${network}\n`;
    envContent += `NETWORK=${network}\n`;
    envContent += `CHAIN_ID=${deploymentConfig.networks[network].chainId}\n\n`;
    
    for (const [contractName, deployment] of Object.entries(deployments)) {
      const envVarName = `${contractName.toUpperCase()}_CONTRACT_ADDRESS`;
      envContent += `${envVarName}=${deployment.address}\n`;
    }
    
    const envFile = path.join(__dirname, '../', `.env.${network}`);
    fs.writeFileSync(envFile, envContent);
    
    console.log(`Environment file generated: ${envFile}`);
    
  } catch (error) {
    console.error('❌ Failed to generate environment file:', error);
  }
}

// Command line interface
const command = process.argv[2];
const network = process.argv[3] || 'sepolia';

switch (command) {
  case 'deploy':
    deployContracts(network);
    break;
  case 'verify':
    verifyContracts(network);
    break;
  case 'env':
    generateEnvFile(network);
    break;
  default:
    console.log(`
Usage: node deploy.js <command> [network]

Commands:
  deploy   Deploy contracts to the specified network
  verify   Verify deployed contracts on Etherscan
  env      Generate environment file with contract addresses

Networks:
  mainnet  Ethereum mainnet
  sepolia  Sepolia testnet (default)
  polygon  Polygon mainnet

Examples:
  node deploy.js deploy sepolia
  node deploy.js verify mainnet
  node deploy.js env polygon
    `);
}

module.exports = {
  deployContracts,
  verifyContracts,
  generateEnvFile
};
