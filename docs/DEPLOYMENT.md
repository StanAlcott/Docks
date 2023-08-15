# Deployment Guide

This guide covers deploying the Metaverse Blockchain Platform to production environments.

## Prerequisites

- Docker and Docker Compose
- Node.js 18+ and npm
- MongoDB 5.0+
- Redis 6.0+
- Domain name and SSL certificate
- Blockchain RPC endpoints (Infura, Alchemy, etc.)

## Environment Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/StanAlcott/Docks.git
   cd Docks
   ```

2. **Install dependencies**
   ```bash
   npm install
   cd contracts && npm install
   cd ../backend && npm install
   cd ../frontend && npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

4. **Update configuration files**
   - Set database URLs
   - Configure blockchain RPC endpoints
   - Set JWT secrets
   - Configure IPFS settings

## Smart Contracts Deployment

1. **Compile contracts**
   ```bash
   cd contracts
   npm run compile
   ```

2. **Deploy to testnet**
   ```bash
   npm run migrate -- --network sepolia
   ```

3. **Deploy to mainnet**
   ```bash
   npm run migrate -- --network mainnet
   ```

4. **Verify contracts**
   ```bash
   npm run verify -- --network mainnet
   ```

## Backend Deployment

### Using Docker

1. **Build the image**
   ```bash
   cd backend
   docker build -t metaverse-backend .
   ```

2. **Run the container**
   ```bash
   docker run -d \
     --name metaverse-backend \
     -p 5000:5000 \
     -e MONGO_URI=mongodb://your-mongo-host:27017/metaverse \
     -e REDIS_URL=redis://your-redis-host:6379 \
     metaverse-backend
   ```

### Using PM2

1. **Install PM2**
   ```bash
   npm install -g pm2
   ```

2. **Start the application**
   ```bash
   cd backend
   pm2 start src/server.js --name metaverse-backend
   ```

3. **Setup process monitoring**
   ```bash
   pm2 startup
   pm2 save
   ```

## Frontend Deployment

### Using Docker

1. **Build the image**
   ```bash
   cd frontend
   docker build -t metaverse-frontend .
   ```

2. **Run the container**
   ```bash
   docker run -d \
     --name metaverse-frontend \
     -p 3000:3000 \
     -e NEXT_PUBLIC_API_URL=https://api.yourdomain.com \
     metaverse-frontend
   ```

### Using Vercel

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Deploy**
   ```bash
   cd frontend
   vercel --prod
   ```

### Using Netlify

1. **Build the project**
   ```bash
   cd frontend
   npm run build
   npm run export
   ```

2. **Deploy the `out` directory to Netlify**

## Full Stack Deployment with Docker Compose

1. **Update docker-compose.yml**
   - Set environment variables
   - Configure volumes
   - Update image tags

2. **Deploy**
   ```bash
   docker-compose up -d
   ```

3. **Monitor logs**
   ```bash
   docker-compose logs -f
   ```

## Nginx Configuration

1. **Install Nginx**
   ```bash
   sudo apt update
   sudo apt install nginx
   ```

2. **Configure SSL**
   ```bash
   sudo certbot --nginx -d yourdomain.com
   ```

3. **Update nginx configuration**
   - Copy `nginx/nginx.conf` to `/etc/nginx/sites-available/metaverse`
   - Enable the site
   - Test and reload

## Database Setup

### MongoDB

1. **Create database**
   ```bash
   mongo
   use metaverse
   db.createUser({
     user: "metaverse_user",
     pwd: "secure_password",
     roles: ["readWrite"]
   })
   ```

2. **Setup indexes**
   ```bash
   mongo metaverse < scripts/mongodb-indexes.js
   ```

### Redis

1. **Configure Redis**
   ```bash
   sudo nano /etc/redis/redis.conf
   ```

2. **Set password**
   ```
   requirepass your_redis_password
   ```

## Monitoring and Logging

1. **Setup log rotation**
   ```bash
   sudo nano /etc/logrotate.d/metaverse
   ```

2. **Monitor with PM2**
   ```bash
   pm2 monit
   ```

3. **Setup alerts**
   - Configure email notifications
   - Setup uptime monitoring
   - Monitor disk space and memory

## Security Considerations

1. **Firewall configuration**
   ```bash
   sudo ufw allow 22
   sudo ufw allow 80
   sudo ufw allow 443
   sudo ufw enable
   ```

2. **SSL/TLS certificates**
   - Use Let's Encrypt for free certificates
   - Configure automatic renewal
   - Use strong cipher suites

3. **Environment security**
   - Keep secrets in environment variables
   - Use strong passwords
   - Regular security updates

## Backup Strategy

1. **Database backups**
   ```bash
   mongodump --db metaverse --out /backup/mongodb/
   ```

2. **File backups**
   ```bash
   tar -czf /backup/uploads/$(date +%Y%m%d).tar.gz uploads/
   ```

3. **Automated backups**
   - Setup cron jobs
   - Store backups offsite
   - Test restore procedures

## Scaling

1. **Horizontal scaling**
   - Use load balancers
   - Multiple backend instances
   - Database clustering

2. **Vertical scaling**
   - Increase server resources
   - Optimize database queries
   - Use caching strategies

## Troubleshooting

### Common Issues

1. **Connection refused**
   - Check if services are running
   - Verify port configurations
   - Check firewall settings

2. **Database connection errors**
   - Verify connection strings
   - Check network connectivity
   - Validate credentials

3. **SSL certificate issues**
   - Check certificate validity
   - Verify domain configuration
   - Test with SSL labs

### Logs

- Backend: `backend/logs/`
- Frontend: Check browser console
- Nginx: `/var/log/nginx/`
- System: `/var/log/syslog`

## Performance Optimization

1. **Database optimization**
   - Add indexes for frequently queried fields
   - Use connection pooling
   - Monitor slow queries

2. **Frontend optimization**
   - Enable gzip compression
   - Use CDN for static assets
   - Implement caching headers

3. **Backend optimization**
   - Use Redis for caching
   - Optimize API endpoints
   - Implement rate limiting
