import { useState, useEffect, useCallback } from 'react';
import apiService from '@/services/api';
import toast from 'react-hot-toast';
import { AssetType } from '@/utils/constants';

interface MarketItem {
  _id: string;
  asset: {
    _id: string;
    tokenId: number;
    name: string;
    description: string;
    image: {
      url: string;
      ipfsHash: string;
      thumbnail?: string;
    };
    type: AssetType;
    owner: {
      _id: string;
      username: string;
      avatar: string;
    };
    creator: {
      _id: string;
      username: string;
      avatar: string;
    };
    metadata: {
      properties: {
        rarity: number;
        value: number;
      };
    };
    stats: {
      views: number;
      favorites: number;
    };
  };
  price: number;
  currency: string;
  isActive: boolean;
  createdAt: string;
  soldAt?: string;
}

interface Auction {
  _id: string;
  asset: {
    _id: string;
    tokenId: number;
    name: string;
    description: string;
    image: {
      url: string;
      ipfsHash: string;
      thumbnail?: string;
    };
    type: AssetType;
    owner: {
      _id: string;
      username: string;
      avatar: string;
    };
    creator: {
      _id: string;
      username: string;
      avatar: string;
    };
    metadata: {
      properties: {
        rarity: number;
        value: number;
      };
    };
    stats: {
      views: number;
      favorites: number;
    };
  };
  startPrice: number;
  reservePrice: number;
  endTime: string;
  highestBid?: {
    bidder: {
      _id: string;
      username: string;
      avatar: string;
    };
    amount: number;
    timestamp: string;
  };
  bids: Array<{
    bidder: {
      _id: string;
      username: string;
      avatar: string;
    };
    amount: number;
    timestamp: string;
  }>;
  isActive: boolean;
  createdAt: string;
}

interface MarketplaceFilters {
  type?: AssetType;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  limit?: number;
  page?: number;
}

export const useMarketplace = () => {
  const [marketItems, setMarketItems] = useState<MarketItem[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    current: 1,
    pages: 1,
    total: 0,
    limit: 20,
  });

  // Fetch marketplace items
  const fetchMarketItems = useCallback(async (filters: MarketplaceFilters = {}) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.getMarketplaceAssets(filters);

      if (response.success) {
        setMarketItems(response.assets);
        setPagination(response.pagination);
      } else {
        throw new Error('Failed to fetch marketplace items');
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Fetch market items error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch active auctions
  const fetchAuctions = useCallback(async (limit = 20, page = 1) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.getAuctions({ limit, page });

      if (response.success) {
        setAuctions(response.auctions);
        setPagination(response.pagination);
      } else {
        throw new Error('Failed to fetch auctions');
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Fetch auctions error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // List asset for sale
  const listAsset = useCallback(async (assetId: string, price: number, currency = 'ETH') => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.listAssetForSale(assetId, price, currency);

      if (response.success) {
        // Update the asset in market items if it's already displayed
        setMarketItems(prev => prev.map(item => 
          item.asset._id === assetId 
            ? { ...item, asset: response.asset, price, isActive: true }
            : item
        ));
        
        toast.success('Asset listed for sale successfully!');
        return response.asset;
      } else {
        throw new Error('Failed to list asset');
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message || 'Failed to list asset for sale');
      console.error('List asset error:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Buy asset
  const buyAsset = useCallback(async (assetId: string, price: number) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.buyAsset(assetId, price);

      if (response.success) {
        // Remove from market items
        setMarketItems(prev => prev.filter(item => item.asset._id !== assetId));
        
        toast.success('Asset purchased successfully!');
        return response.asset;
      } else {
        throw new Error('Failed to buy asset');
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message || 'Failed to purchase asset');
      console.error('Buy asset error:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Cancel listing
  const cancelListing = useCallback(async (assetId: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.cancelListing(assetId);

      if (response.success) {
        // Remove from market items or update status
        setMarketItems(prev => prev.map(item => 
          item.asset._id === assetId 
            ? { ...item, isActive: false }
            : item
        ));
        
        toast.success('Listing cancelled successfully!');
        return true;
      } else {
        throw new Error('Failed to cancel listing');
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message || 'Failed to cancel listing');
      console.error('Cancel listing error:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Create auction
  const createAuction = useCallback(async (
    assetId: string, 
    startingBid: number, 
    reservePrice?: number, 
    duration?: number
  ) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.createAuction(assetId, startingBid, reservePrice, duration);

      if (response.success) {
        toast.success('Auction created successfully!');
        return response.auction;
      } else {
        throw new Error('Failed to create auction');
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message || 'Failed to create auction');
      console.error('Create auction error:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Place bid
  const placeBid = useCallback(async (assetId: string, bidAmount: number) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.placeBid(assetId, bidAmount);

      if (response.success) {
        // Update auction with new bid
        setAuctions(prev => prev.map(auction => {
          if (auction.asset._id === assetId) {
            return {
              ...auction,
              bids: [...auction.bids, response.bid],
              highestBid: response.bid,
            };
          }
          return auction;
        }));
        
        toast.success('Bid placed successfully!');
        return response.bid;
      } else {
        throw new Error('Failed to place bid');
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message || 'Failed to place bid');
      console.error('Place bid error:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // End auction
  const endAuction = useCallback(async (assetId: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.endAuction(assetId);

      if (response.success) {
        // Remove from active auctions
        setAuctions(prev => prev.filter(auction => auction.asset._id !== assetId));
        
        toast.success('Auction ended successfully!');
        return response.asset;
      } else {
        throw new Error('Failed to end auction');
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message || 'Failed to end auction');
      console.error('End auction error:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Search marketplace
  const searchMarketplace = useCallback(async (query: string, filters: MarketplaceFilters = {}) => {
    try {
      setIsLoading(true);
      setError(null);

      const params = { ...filters, search: query };
      const response = await apiService.getMarketplaceAssets(params);

      if (response.success) {
        setMarketItems(response.assets);
        setPagination(response.pagination);
      } else {
        throw new Error('Failed to search marketplace');
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Search marketplace error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load more items (pagination)
  const loadMore = useCallback(async (filters: MarketplaceFilters = {}) => {
    if (pagination.current >= pagination.pages || isLoading) return;

    try {
      setIsLoading(true);

      const params = {
        ...filters,
        page: pagination.current + 1,
        limit: pagination.limit,
      };

      const response = await apiService.getMarketplaceAssets(params);

      if (response.success) {
        setMarketItems(prev => [...prev, ...response.assets]);
        setPagination(response.pagination);
      } else {
        throw new Error('Failed to load more items');
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Load more items error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [pagination, isLoading]);

  // Get auction time remaining
  const getTimeRemaining = useCallback((endTime: string) => {
    const now = new Date().getTime();
    const end = new Date(endTime).getTime();
    const difference = end - now;

    if (difference <= 0) {
      return { expired: true, timeString: 'Auction ended' };
    }

    const days = Math.floor(difference / (1000 * 60 * 60 * 24));
    const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));

    let timeString = '';
    if (days > 0) timeString += `${days}d `;
    if (hours > 0) timeString += `${hours}h `;
    if (minutes > 0) timeString += `${minutes}m`;

    return { expired: false, timeString: timeString.trim() || 'Less than 1 minute' };
  }, []);

  // Check if auction is ending soon
  const isAuctionEndingSoon = useCallback((endTime: string, thresholdMinutes = 60) => {
    const now = new Date().getTime();
    const end = new Date(endTime).getTime();
    const difference = end - now;
    const thresholdMs = thresholdMinutes * 60 * 1000;

    return difference > 0 && difference <= thresholdMs;
  }, []);

  return {
    marketItems,
    auctions,
    isLoading,
    error,
    pagination,
    fetchMarketItems,
    fetchAuctions,
    listAsset,
    buyAsset,
    cancelListing,
    createAuction,
    placeBid,
    endAuction,
    searchMarketplace,
    loadMore,
    hasMore: pagination.current < pagination.pages,
    getTimeRemaining,
    isAuctionEndingSoon,
  };
};
