import axios, { AxiosInstance, AxiosResponse } from 'axios';
import toast from 'react-hot-toast';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.api.interceptors.response.use(
      (response) => {
        return response;
      },
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        
        const message = error.response?.data?.message || 'An error occurred';
        toast.error(message);
        
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async generateNonce(walletAddress: string): Promise<string> {
    const response = await this.api.post('/auth/nonce', { walletAddress });
    return response.data.nonce;
  }

  async authenticateWallet(walletAddress: string, signature: string, nonce: string) {
    const response = await this.api.post('/auth/wallet', {
      walletAddress,
      signature,
      nonce,
    });
    return response.data;
  }

  async registerUser(walletAddress: string, userData: any) {
    const response = await this.api.post('/auth/register', {
      walletAddress,
      ...userData,
    });
    return response.data;
  }

  async refreshToken(token: string) {
    const response = await this.api.post('/auth/refresh', { token });
    return response.data;
  }

  async verifyToken() {
    const response = await this.api.get('/auth/verify');
    return response.data;
  }

  // User endpoints
  async getUserProfile(identifier: string) {
    const response = await this.api.get(`/user/profile/${identifier}`);
    return response.data;
  }

  async updateUserProfile(data: any) {
    const response = await this.api.put('/user/profile', data);
    return response.data;
  }

  async getUserAssets(params?: any) {
    const response = await this.api.get('/user/assets', { params });
    return response.data;
  }

  async getUserCreatedAssets(params?: any) {
    const response = await this.api.get('/user/created', { params });
    return response.data;
  }

  async getUserFavorites(params?: any) {
    const response = await this.api.get('/user/favorites', { params });
    return response.data;
  }

  async addFavorite(assetId: string) {
    const response = await this.api.post(`/user/favorites/${assetId}`);
    return response.data;
  }

  async removeFavorite(assetId: string) {
    const response = await this.api.delete(`/user/favorites/${assetId}`);
    return response.data;
  }

  async getUserStats() {
    const response = await this.api.get('/user/stats');
    return response.data;
  }

  async getLeaderboard(limit = 10) {
    const response = await this.api.get('/user/leaderboard', { params: { limit } });
    return response.data;
  }

  // Asset endpoints
  async getAssets(params?: any) {
    const response = await this.api.get('/assets', { params });
    return response.data;
  }

  async getFeaturedAssets(limit = 10) {
    const response = await this.api.get('/assets/featured', { params: { limit } });
    return response.data;
  }

  async getAsset(id: string) {
    const response = await this.api.get(`/assets/${id}`);
    return response.data;
  }

  async createAsset(data: any) {
    const response = await this.api.post('/assets', data);
    return response.data;
  }

  async updateAsset(id: string, data: any) {
    const response = await this.api.put(`/assets/${id}`, data);
    return response.data;
  }

  async deleteAsset(id: string) {
    const response = await this.api.delete(`/assets/${id}`);
    return response.data;
  }

  async toggleFavorite(assetId: string) {
    const response = await this.api.post(`/assets/${assetId}/favorite`);
    return response.data;
  }

  // Marketplace endpoints
  async getMarketplaceAssets(params?: any) {
    const response = await this.api.get('/marketplace', { params });
    return response.data;
  }

  async getAuctions(params?: any) {
    const response = await this.api.get('/marketplace/auctions', { params });
    return response.data;
  }

  async listAssetForSale(assetId: string, price: number, currency = 'ETH') {
    const response = await this.api.post('/marketplace/list', {
      assetId,
      price,
      currency,
    });
    return response.data;
  }

  async buyAsset(assetId: string, price: number) {
    const response = await this.api.post('/marketplace/buy', {
      assetId,
      price,
    });
    return response.data;
  }

  async cancelListing(assetId: string) {
    const response = await this.api.post('/marketplace/cancel', { assetId });
    return response.data;
  }

  async createAuction(assetId: string, startingBid: number, reservePrice?: number, duration?: number) {
    const response = await this.api.post('/marketplace/auction/create', {
      assetId,
      startingBid,
      reservePrice,
      duration,
    });
    return response.data;
  }

  async placeBid(assetId: string, bidAmount: number) {
    const response = await this.api.post('/marketplace/auction/bid', {
      assetId,
      bidAmount,
    });
    return response.data;
  }

  async endAuction(assetId: string) {
    const response = await this.api.post('/marketplace/auction/end', { assetId });
    return response.data;
  }

  // DAO endpoints
  async getProposals(params?: any) {
    const response = await this.api.get('/dao/proposals', { params });
    return response.data;
  }

  async getProposal(id: number) {
    const response = await this.api.get(`/dao/proposals/${id}`);
    return response.data;
  }

  async createProposal(data: any) {
    const response = await this.api.post('/dao/proposals', data);
    return response.data;
  }

  async voteOnProposal(proposalId: number, support: boolean, reason?: string) {
    const response = await this.api.post('/dao/vote', {
      proposalId,
      support,
      reason,
    });
    return response.data;
  }

  async getVotingPower() {
    const response = await this.api.get('/dao/voting-power');
    return response.data;
  }

  async getDelegates(params?: any) {
    const response = await this.api.get('/dao/delegates', { params });
    return response.data;
  }

  async delegateVotes(delegatee: string) {
    const response = await this.api.post('/dao/delegate', { delegatee });
    return response.data;
  }

  async getDAOStats() {
    const response = await this.api.get('/dao/stats');
    return response.data;
  }

  // World endpoints
  async getWorlds() {
    const response = await this.api.get('/world/worlds');
    return response.data;
  }

  async getWorld(id: string) {
    const response = await this.api.get(`/world/worlds/${id}`);
    return response.data;
  }

  async getWorldAssets(worldId: string, params?: any) {
    const response = await this.api.get(`/world/worlds/${worldId}/assets`, { params });
    return response.data;
  }

  async placeAssetInWorld(worldId: string, assetId: string, coordinates: any, rotation?: any, scale?: any) {
    const response = await this.api.post(`/world/worlds/${worldId}/assets/${assetId}/place`, {
      coordinates,
      rotation,
      scale,
    });
    return response.data;
  }

  async removeAssetFromWorld(worldId: string, assetId: string) {
    const response = await this.api.delete(`/world/worlds/${worldId}/assets/${assetId}/remove`);
    return response.data;
  }

  async getWorldPlayers(worldId: string) {
    const response = await this.api.get(`/world/worlds/${worldId}/players`);
    return response.data;
  }

  async joinWorld(worldId: string, spawnPoint?: any) {
    const response = await this.api.post(`/world/worlds/${worldId}/join`, { spawnPoint });
    return response.data;
  }

  async leaveWorld(worldId: string) {
    const response = await this.api.post(`/world/worlds/${worldId}/leave`);
    return response.data;
  }

  async searchWorlds(query: string, params?: any) {
    const response = await this.api.get('/world/search', {
      params: { q: query, ...params },
    });
    return response.data;
  }
}

export default new ApiService();
