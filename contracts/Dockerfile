FROM node:18-alpine

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apk add --no-cache git

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S truffle -u 1001

# Change ownership
RUN chown -R truffle:nodejs /app
USER truffle

# Expose port for Ganache if needed
EXPOSE 8545

# Default command
CMD ["truffle", "compile"]
