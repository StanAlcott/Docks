# Metaverse Blockchain Platform

A decentralized virtual world platform built on blockchain technology, enabling users to create, trade, and interact with unique digital assets in immersive 3D environments.

## 🌟 Features

### Core Platform
- **Digital Identity System**: Decentralized identity management with wallet-based authentication
- **NFT Asset Creation**: Create and manage virtual assets including land, buildings, avatars, items, and more
- **3D Virtual Worlds**: Explore immersive virtual environments with real-time interaction
- **Marketplace**: Trade assets through auctions and direct sales
- **DAO Governance**: Community-driven decision making with voting mechanisms

### Blockchain Integration
- **Smart Contracts**: Ethereum-based contracts for asset management and trading
- **Web3 Wallet Support**: MetaMask, WalletConnect, and other Web3 wallets
- **IPFS Storage**: Decentralized storage for metadata and assets
- **Cross-chain Compatibility**: Support for multiple blockchain networks

### User Experience
- **3D Web Interface**: Browser-based 3D world exploration using Three.js
- **Mobile Responsive**: Optimized for desktop and mobile devices
- **Real-time Communication**: Voice chat and messaging in virtual worlds
- **Social Features**: Friend systems, communities, and events

## 🏗️ Architecture

### Smart Contracts
- **DigitalIdentity.sol**: Manages decentralized user identities
- **MetaverseAssets.sol**: NFT contract for virtual assets
- **NFTMarketplace.sol**: Trading and auction functionality
- **MetaverseDAO.sol**: Governance and voting system

### Backend Services
- **Node.js/Express**: RESTful API server
- **MongoDB**: Database for user data and asset metadata
- **Redis**: Caching and session management
- **IPFS**: Decentralized file storage

### Frontend
- **Next.js**: React-based web application
- **Three.js**: 3D graphics and virtual world rendering
- **Web3 Integration**: Blockchain wallet connections
- **Tailwind CSS**: Modern UI styling

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- MongoDB
- Redis
- MetaMask or compatible Web3 wallet

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/StanAlcott/Docks.git
cd Docks
```

2. **Install dependencies**
```bash
# Install root dependencies
npm install

# Install smart contract dependencies
cd contracts && npm install

# Install backend dependencies
cd ../backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

3. **Environment Setup**
```bash
# Copy environment files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# Configure your environment variables
```

4. **Start Local Blockchain**
```bash
# Start local Ethereum node (Hardhat)
npx hardhat node
```

5. **Deploy Smart Contracts**
```bash
cd contracts
npx truffle migrate --network development
```

6. **Start Backend Services**
```bash
cd backend
npm run dev
```

7. **Start Frontend**
```bash
cd frontend
npm run dev
```

8. **Access the Application**
- Frontend: http://localhost:3001
- Backend API: http://localhost:3000
- Blockchain: http://localhost:8545

## 📁 Project Structure

```
metaverse-blockchain/
├── contracts/                 # Smart contracts
│   ├── contracts/            # Solidity contracts
│   ├── migrations/           # Deployment scripts
│   ├── test/                # Contract tests
│   └── package.json
├── backend/                  # Backend services
│   ├── src/
│   │   ├── controllers/     # API controllers
│   │   ├── models/         # Database models
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   └── utils/          # Utilities
│   ├── tests/              # API tests
│   └── package.json
├── frontend/                # Frontend application
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/         # Next.js pages
│   │   ├── services/      # API services
│   │   └── styles/        # CSS styles
│   └── package.json
├── docs/                   # Documentation
└── README.md
```

## 🛠️ Development

### Smart Contract Development
```bash
cd contracts

# Compile contracts
npx truffle compile

# Run tests
npx truffle test

# Deploy to testnet
npx truffle migrate --network goerli
```

### Backend Development
```bash
cd backend

# Start development server
npm run dev

# Run tests
npm test

# Lint code
npm run lint
```

### Frontend Development
```bash
cd frontend

# Start development server
npm run dev

# Build for production
npm run build

# Run tests
npm test
```

## 🧪 Testing

### Smart Contract Tests
```bash
cd contracts
npx truffle test
```

### Backend API Tests
```bash
cd backend
npm test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/metaverse
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key
RPC_URL=http://localhost:8545
CHAIN_ID=31337
```

#### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
NEXT_PUBLIC_CHAIN_ID=31337
NEXT_PUBLIC_RPC_URL=http://localhost:8545
```

## 🌐 Deployment

### Smart Contracts
```bash
# Deploy to mainnet
npx truffle migrate --network mainnet
```

### Backend
```bash
# Build and deploy
npm run build
npm start
```

### Frontend
```bash
# Build and deploy
npm run build
npm start
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔗 Links

- **Website**: https://metaverse-platform.com
- **Documentation**: https://docs.metaverse-platform.com
- **Discord**: https://discord.gg/metaverse
- **Twitter**: https://twitter.com/metaverse

## 🙏 Acknowledgments

- Ethereum Foundation
- OpenZeppelin for secure smart contract libraries
- Three.js community for 3D graphics
- Next.js team for the React framework

---

**Built with ❤️ by the Metaverse Development Team**
