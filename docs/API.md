# API Documentation

## Authentication

All API endpoints require authentication except for public endpoints. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Base URL

```
http://localhost:5000/api/v1
```

## Authentication Endpoints

### POST /auth/register
Register a new user account.

**Request Body:**
```json
{
  "username": "string",
  "email": "string",
  "password": "string",
  "walletAddress": "string"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "string",
      "username": "string",
      "email": "string",
      "walletAddress": "string"
    },
    "tokens": {
      "accessToken": "string",
      "refreshToken": "string"
    }
  }
}
```

### POST /auth/login
Login with email and password.

**Request Body:**
```json
{
  "email": "string",
  "password": "string"
}
```

### POST /auth/wallet-login
Login with wallet signature.

**Request Body:**
```json
{
  "address": "string",
  "signature": "string",
  "message": "string"
}
```

## Asset Endpoints

### GET /assets
Get list of assets with pagination.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)
- `type` (optional): Filter by asset type
- `owner` (optional): Filter by owner address

### POST /assets
Create a new asset.

**Request Body:**
```json
{
  "name": "string",
  "description": "string",
  "type": "LAND|ITEM|CHARACTER|BUILDING|VEHICLE|WEAPON|CLOTHING|ART|OTHER",
  "metadata": {
    "properties": {
      "rarity": "number",
      "value": "number"
    }
  },
  "image": {
    "url": "string",
    "ipfsHash": "string"
  }
}
```

### GET /assets/:id
Get asset details by ID.

### PUT /assets/:id
Update asset details.

### DELETE /assets/:id
Delete an asset.

## Marketplace Endpoints

### GET /marketplace/listings
Get marketplace listings.

**Query Parameters:**
- `page` (optional): Page number
- `limit` (optional): Items per page
- `type` (optional): Listing type (fixed_price, auction)
- `status` (optional): Listing status

### POST /marketplace/listings
Create a new listing.

**Request Body:**
```json
{
  "assetId": "string",
  "price": "number",
  "currency": "ETH|USDC|USDT|DAI",
  "type": "fixed_price|auction",
  "duration": "number" // for auctions, in seconds
}
```

### POST /marketplace/listings/:id/buy
Buy a listed item.

**Request Body:**
```json
{
  "paymentMethod": "native|token",
  "tokenAddress": "string" // if paymentMethod is token
}
```

### POST /marketplace/listings/:id/bid
Place a bid on an auction.

**Request Body:**
```json
{
  "amount": "number"
}
```

## DAO Endpoints

### GET /dao/proposals
Get DAO proposals.

### POST /dao/proposals
Create a new proposal.

**Request Body:**
```json
{
  "title": "string",
  "description": "string",
  "targets": ["string"],
  "values": ["number"],
  "calldatas": ["string"],
  "category": "treasury|governance|technical|community"
}
```

### POST /dao/proposals/:id/vote
Vote on a proposal.

**Request Body:**
```json
{
  "support": "boolean"
}
```

## World Endpoints

### GET /world/scenes
Get virtual world scenes.

### POST /world/scenes
Create a new scene.

### GET /world/scenes/:id
Get scene details.

### PUT /world/scenes/:id
Update scene.

## Error Responses

All error responses follow this format:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "field": "string",
      "message": "string"
    }
  ]
}
```

## Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error
