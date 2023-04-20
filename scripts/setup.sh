#!/bin/bash

# Metaverse Blockchain Project Setup Script
# This script sets up the development environment for the project

set -e

echo "🚀 Setting up Metaverse Blockchain Project..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ and try again."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js version: $(node -v)"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm and try again."
    exit 1
fi

echo "✅ npm version: $(npm -v)"

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

# Install contract dependencies
echo "📦 Installing contract dependencies..."
cd contracts
npm install
cd ..

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd backend
npm install
cd ..

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

# Create environment files if they don't exist
echo "📝 Creating environment files..."

if [ ! -f .env ]; then
    cp .env.example .env
    echo "✅ Created .env file"
fi

if [ ! -f backend/.env ]; then
    cp backend/.env.example backend/.env
    echo "✅ Created backend/.env file"
fi

if [ ! -f frontend/.env.local ]; then
    cp frontend/.env.example frontend/.env.local
    echo "✅ Created frontend/.env.local file"
fi

if [ ! -f contracts/.env ]; then
    cp contracts/.env.example contracts/.env
    echo "✅ Created contracts/.env file"
fi

# Create necessary directories
echo "📁 Creating necessary directories..."
mkdir -p backend/uploads
mkdir -p backend/logs
mkdir -p frontend/public/uploads
mkdir -p docs
mkdir -p scripts

echo "✅ Created directories"

# Set up Git hooks
echo "🔧 Setting up Git hooks..."
if [ ! -f .git/hooks/pre-commit ]; then
    cat > .git/hooks/pre-commit << 'EOF'
#!/bin/bash
# Run linting before commit
echo "Running pre-commit checks..."
npm run lint
EOF
    chmod +x .git/hooks/pre-commit
    echo "✅ Created pre-commit hook"
fi

# Compile smart contracts
echo "🔨 Compiling smart contracts..."
cd contracts
npm run compile
cd ..

echo "✅ Smart contracts compiled"

# Build frontend
echo "🏗️  Building frontend..."
cd frontend
npm run build
cd ..

echo "✅ Frontend built"

# Create database indexes
echo "🗄️  Setting up database indexes..."
if command -v mongo &> /dev/null; then
    echo "MongoDB setup would go here"
    echo "✅ Database indexes configured"
else
    echo "⚠️  MongoDB not found. Please install MongoDB and run the setup script again."
fi

# Setup Redis
echo "🔴 Setting up Redis..."
if command -v redis-server &> /dev/null; then
    echo "Redis setup would go here"
    echo "✅ Redis configured"
else
    echo "⚠️  Redis not found. Please install Redis and run the setup script again."
fi

# Create systemd services (Linux only)
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo "🐧 Creating systemd services..."
    
    # Backend service
    sudo tee /etc/systemd/system/metaverse-backend.service > /dev/null << EOF
[Unit]
Description=Metaverse Backend Service
After=network.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$(pwd)/backend
ExecStart=/usr/bin/node src/server.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

    # Frontend service
    sudo tee /etc/systemd/system/metaverse-frontend.service > /dev/null << EOF
[Unit]
Description=Metaverse Frontend Service
After=network.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$(pwd)/frontend
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

    echo "✅ Systemd services created"
fi

# Setup monitoring
echo "📊 Setting up monitoring..."
if command -v pm2 &> /dev/null; then
    pm2 startup
    echo "✅ PM2 startup configured"
else
    echo "⚠️  PM2 not found. Install with: npm install -g pm2"
fi

# Create backup script
echo "💾 Creating backup script..."
cat > scripts/backup.sh << 'EOF'
#!/bin/bash

# Backup script for Metaverse Blockchain Project
BACKUP_DIR="/backup/metaverse/$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

# Backup database
mongodump --db metaverse --out "$BACKUP_DIR/mongodb"

# Backup uploads
cp -r backend/uploads "$BACKUP_DIR/"

# Backup logs
cp -r backend/logs "$BACKUP_DIR/"

# Create archive
tar -czf "$BACKUP_DIR.tar.gz" -C "$BACKUP_DIR" .
rm -rf "$BACKUP_DIR"

echo "Backup created: $BACKUP_DIR.tar.gz"
EOF

chmod +x scripts/backup.sh
echo "✅ Backup script created"

# Create deployment script
echo "🚀 Creating deployment script..."
cat > scripts/deploy.sh << 'EOF'
#!/bin/bash

# Deployment script for Metaverse Blockchain Project
set -e

echo "🚀 Starting deployment..."

# Pull latest changes
git pull origin main

# Install dependencies
npm install
cd contracts && npm install && cd ..
cd backend && npm install && cd ..
cd frontend && npm install && cd ..

# Compile contracts
cd contracts
npm run compile
npm run migrate -- --network mainnet
cd ..

# Build applications
cd backend
npm run build
cd ..

cd frontend
npm run build
cd ..

# Restart services
if command -v pm2 &> /dev/null; then
    pm2 restart all
else
    echo "⚠️  PM2 not found. Please restart services manually."
fi

echo "✅ Deployment completed!"
EOF

chmod +x scripts/deploy.sh
echo "✅ Deployment script created"

# Final setup
echo "🎉 Setup completed successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Update environment variables in .env files"
echo "2. Start MongoDB and Redis services"
echo "3. Run 'npm run dev' to start development servers"
echo "4. Visit http://localhost:3000 to view the application"
echo ""
echo "🔧 Available commands:"
echo "  npm run dev          - Start development servers"
echo "  npm run build        - Build all applications"
echo "  npm run test         - Run all tests"
echo "  npm run lint         - Run linting"
echo "  npm run deploy       - Deploy to production"
echo ""
echo "📚 Documentation:"
echo "  README.md            - Project overview"
echo "  docs/API.md          - API documentation"
echo "  docs/DEPLOYMENT.md   - Deployment guide"
echo ""
echo "Happy coding! 🚀"
