# Metaverse Blockchain Project

A decentralized platform for virtual worlds, digital assets, and social interaction built on blockchain technology.

## 🌟 Features

### Core Functionality
- **Decentralized Identity (DID)**: Secure, self-sovereign identity management
- **NFT Marketplace**: Trade virtual assets including land, items, characters, and buildings
- **DAO Governance**: Community-driven decision making with voting and proposals
- **3D Virtual Worlds**: Immersive 3D environments with WebGL/Three.js
- **Cross-platform Interoperability**: Seamless asset and identity migration
- **Smart Contracts**: Automated asset trading and identity verification

### Technical Features
- **Blockchain Integration**: Ethereum, Polygon, BSC support
- **IPFS Storage**: Decentralized file storage for assets and metadata
- **Web3 Wallet Integration**: MetaMask, WalletConnect, Coinbase Wallet
- **Real-time Communication**: WebSocket-based chat and notifications
- **Mobile Responsive**: Optimized for desktop and mobile devices
- **PWA Support**: Progressive Web App capabilities

## 🏗️ Architecture

### Smart Contracts
- `DigitalIdentity.sol`: Decentralized identity management
- `MetaverseAssets.sol`: NFT-based virtual asset management
- `NFTMarketplace.sol`: Asset trading and auction platform
- `MetaverseDAO.sol`: Governance and voting system

### Backend Services
- **Express.js API**: RESTful API with authentication and authorization
- **MongoDB**: User data, asset metadata, and application state
- **Redis**: Caching and session management
- **WebSocket**: Real-time communication and notifications

### Frontend Application
- **Next.js**: React-based web application
- **Three.js**: 3D graphics and virtual world rendering
- **Tailwind CSS**: Modern, responsive UI design
- **Web3.js**: Blockchain interaction and wallet integration

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm/yarn
- MongoDB 5.0+
- Redis 6.0+
- Git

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

   # Install contract dependencies
   cd contracts && npm install

   # Install backend dependencies
   cd ../backend && npm install

   # Install frontend dependencies
   cd ../frontend && npm install
   ```

3. **Environment Setup**
   ```bash
   # Copy environment files
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

4. **Database Setup**
   ```bash
   # Start MongoDB and Redis
   mongod
   redis-server
   ```

5. **Deploy Smart Contracts**
   ```bash
   cd contracts
   npm run compile
   npm run migrate
   ```

6. **Start Development Servers**
   ```bash
   # Terminal 1: Backend
   cd backend && npm run dev

   # Terminal 2: Frontend
   cd frontend && npm run dev
   ```

## 📁 Project Structure

```
metaverse-blockchain-project/
├── contracts/                 # Smart contracts
│   ├── contracts/            # Solidity contracts
│   ├── migrations/           # Deployment scripts
│   ├── test/                # Contract tests
│   └── truffle-config.js    # Truffle configuration
├── backend/                  # Backend API
│   ├── src/
│   │   ├── controllers/     # Route controllers
│   │   ├── models/          # Database models
│   │   ├── routes/          # API routes
│   │   ├── middleware/      # Express middleware
│   │   ├── services/        # Business logic
│   │   └── utils/           # Utility functions
│   └── package.json
├── frontend/                 # Frontend application
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Next.js pages
│   │   ├── hooks/           # Custom React hooks
│   │   ├── utils/           # Utility functions
│   │   └── styles/          # CSS and styling
│   └── package.json
├── docs/                     # Documentation
├── scripts/                  # Deployment and utility scripts
└── README.md
```

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
# Database
MONGO_URI=mongodb://localhost:27017/metaverse
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRE=30d

# Blockchain
ETHEREUM_RPC_URL=https://mainnet.infura.io/v3/YOUR_PROJECT_ID
PRIVATE_KEY=your-private-key

# IPFS
IPFS_URL=https://ipfs.infura.io:5001
IPFS_PROJECT_ID=your-project-id
IPFS_PROJECT_SECRET=your-project-secret
```

#### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_IPFS_URL=https://ipfs.infura.io:5001
NEXT_PUBLIC_INFURA_PROJECT_ID=your-project-id
```

## 🧪 Testing

### Smart Contract Tests
```bash
cd contracts
npm test
```

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 🚀 Deployment

### Smart Contracts
```bash
cd contracts
npm run migrate --network mainnet
```

### Backend
```bash
cd backend
npm run build
npm start
```

### Frontend
```bash
cd frontend
npm run build
npm start
```

## 📚 API Documentation

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/refresh` - Refresh token

### Assets
- `GET /api/v1/assets` - List assets
- `POST /api/v1/assets` - Create asset
- `GET /api/v1/assets/:id` - Get asset details
- `PUT /api/v1/assets/:id` - Update asset
- `DELETE /api/v1/assets/:id` - Delete asset

### Marketplace
- `GET /api/v1/marketplace/listings` - List marketplace items
- `POST /api/v1/marketplace/listings` - Create listing
- `POST /api/v1/marketplace/listings/:id/buy` - Buy item

### DAO
- `GET /api/v1/dao/proposals` - List proposals
- `POST /api/v1/dao/proposals` - Create proposal
- `POST /api/v1/dao/proposals/:id/vote` - Vote on proposal

## 🔒 Security

- **Smart Contract Audits**: All contracts undergo security audits
- **Input Validation**: Comprehensive input sanitization and validation
- **Rate Limiting**: API rate limiting to prevent abuse
- **CORS Configuration**: Proper CORS settings for cross-origin requests
- **JWT Authentication**: Secure token-based authentication
- **Encryption**: Data encryption at rest and in transit

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: [docs.metaverse.com](https://docs.metaverse.com)
- **Discord**: [discord.gg/metaverse](https://discord.gg/metaverse)
- **Twitter**: [@metaverse](https://twitter.com/metaverse)
- **Email**: support@metaverse.com

## 🗺️ Roadmap

### Phase 1 (Completed)
- [x] Smart contract development
- [x] Basic frontend interface
- [x] User authentication
- [x] Asset creation and management

### Phase 2 (In Progress)
- [ ] Advanced 3D world features
- [ ] Mobile application
- [ ] VR/AR support
- [ ] Social features

### Phase 3 (Planned)
- [ ] Cross-chain interoperability
- [ ] Advanced AI integration
- [ ] Enterprise features
- [ ] International expansion

## 🙏 Acknowledgments

- OpenZeppelin for smart contract libraries
- Three.js for 3D graphics
- Next.js for the frontend framework
- Express.js for the backend API
- MongoDB and Redis for data storage

---

Built with ❤️ by the Metaverse Team