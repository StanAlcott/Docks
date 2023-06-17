import { useState, useEffect, useCallback } from 'react';
import apiService from '@/services/api';
import toast from 'react-hot-toast';
import { AssetType } from '@/utils/constants';

interface Asset {
  _id: string;
  tokenId: number;
  contractAddress: string;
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
  type: AssetType;
  name: string;
  description: string;
  image: {
    url: string;
    ipfsHash: string;
    thumbnail?: string;
  };
  metadata: {
    ipfsHash: string;
    attributes?: Array<{
      trait_type: string;
      value: string | number | boolean;
    }>;
    properties: {
      rarity: number;
      value: number;
      dimensions?: {
        width: number;
        height: number;
        depth: number;
      };
      colors?: string[];
      materials?: string[];
      animations?: string[];
    };
  };
  location: {
    world: string;
    coordinates: {
      x: number;
      y: number;
      z: number;
    };
    rotation: {
      x: number;
      y: number;
      z: number;
    };
    scale: {
      x: number;
      y: number;
      z: number;
    };
  };
  market: {
    isListed: boolean;
    price: number;
    currency: string;
    listingDate?: string;
    auction?: {
      isAuction: boolean;
      startPrice: number;
      reservePrice: number;
      endTime?: string;
      bids: Array<{
        bidder: string;
        amount: number;
        timestamp: string;
      }>;
      highestBid?: {
        bidder: string;
        amount: number;
        timestamp: string;
      };
    };
  };
  permissions: {
    isTradeable: boolean;
    isTransferable: boolean;
    isResellable: boolean;
    royalty: number;
  };
  stats: {
    views: number;
    favorites: number;
    shares: number;
    trades: number;
  };
  tags: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AssetFilters {
  type?: AssetType;
  minPrice?: number;
  maxPrice?: number;
  rarity?: number;
  search?: string;
  sort?: string;
  limit?: number;
  page?: number;
}

interface UseAssetsOptions {
  autoFetch?: boolean;
  filters?: AssetFilters;
}

export const useAssets = (options: UseAssetsOptions = {}) => {
  const { autoFetch = true, filters = {} } = options;

  const [assets, setAssets] = useState<Asset[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    current: 1,
    pages: 1,
    total: 0,
    limit: 20,
  });

  // Fetch assets
  const fetchAssets = useCallback(async (customFilters?: AssetFilters) => {
    try {
      setIsLoading(true);
      setError(null);

      const params = { ...filters, ...customFilters };
      const response = await apiService.getAssets(params);

      if (response.success) {
        setAssets(response.assets);
        setPagination(response.pagination);
      } else {
        throw new Error('Failed to fetch assets');
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Fetch assets error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  // Fetch featured assets
  const fetchFeaturedAssets = useCallback(async (limit = 10) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.getFeaturedAssets(limit);

      if (response.success) {
        setAssets(response.assets);
      } else {
        throw new Error('Failed to fetch featured assets');
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Fetch featured assets error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch single asset
  const fetchAsset = useCallback(async (id: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.getAsset(id);

      if (response.success) {
        return response.asset;
      } else {
        throw new Error('Failed to fetch asset');
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Fetch asset error:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Create asset
  const createAsset = useCallback(async (assetData: any) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.createAsset(assetData);

      if (response.success) {
        setAssets(prev => [response.asset, ...prev]);
        toast.success('Asset created successfully!');
        return response.asset;
      } else {
        throw new Error('Failed to create asset');
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message || 'Failed to create asset');
      console.error('Create asset error:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Update asset
  const updateAsset = useCallback(async (id: string, data: any) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.updateAsset(id, data);

      if (response.success) {
        setAssets(prev => prev.map(asset => 
          asset._id === id ? response.asset : asset
        ));
        toast.success('Asset updated successfully!');
        return response.asset;
      } else {
        throw new Error('Failed to update asset');
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message || 'Failed to update asset');
      console.error('Update asset error:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Delete asset
  const deleteAsset = useCallback(async (id: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.deleteAsset(id);

      if (response.success) {
        setAssets(prev => prev.filter(asset => asset._id !== id));
        toast.success('Asset deleted successfully!');
        return true;
      } else {
        throw new Error('Failed to delete asset');
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message || 'Failed to delete asset');
      console.error('Delete asset error:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Toggle favorite
  const toggleFavorite = useCallback(async (assetId: string) => {
    try {
      const response = await apiService.toggleFavorite(assetId);

      if (response.success) {
        setAssets(prev => prev.map(asset => {
          if (asset._id === assetId) {
            return {
              ...asset,
              stats: {
                ...asset.stats,
                favorites: response.isFavorite 
                  ? asset.stats.favorites + 1 
                  : asset.stats.favorites - 1
              }
            };
          }
          return asset;
        }));

        toast.success(
          response.isFavorite 
            ? 'Added to favorites!' 
            : 'Removed from favorites!'
        );
        return response.isFavorite;
      } else {
        throw new Error('Failed to toggle favorite');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update favorites');
      console.error('Toggle favorite error:', err);
      return false;
    }
  }, []);

  // Search assets
  const searchAssets = useCallback(async (query: string, searchFilters?: AssetFilters) => {
    try {
      setIsLoading(true);
      setError(null);

      const params = { ...filters, ...searchFilters, search: query };
      const response = await apiService.getAssets(params);

      if (response.success) {
        setAssets(response.assets);
        setPagination(response.pagination);
      } else {
        throw new Error('Failed to search assets');
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Search assets error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  // Load more assets (pagination)
  const loadMore = useCallback(async () => {
    if (pagination.current >= pagination.pages || isLoading) return;

    try {
      setIsLoading(true);

      const params = {
        ...filters,
        page: pagination.current + 1,
        limit: pagination.limit,
      };

      const response = await apiService.getAssets(params);

      if (response.success) {
        setAssets(prev => [...prev, ...response.assets]);
        setPagination(response.pagination);
      } else {
        throw new Error('Failed to load more assets');
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Load more assets error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [filters, pagination, isLoading]);

  // Auto-fetch on mount
  useEffect(() => {
    if (autoFetch) {
      fetchAssets();
    }
  }, [autoFetch, fetchAssets]);

  return {
    assets,
    isLoading,
    error,
    pagination,
    fetchAssets,
    fetchFeaturedAssets,
    fetchAsset,
    createAsset,
    updateAsset,
    deleteAsset,
    toggleFavorite,
    searchAssets,
    loadMore,
    hasMore: pagination.current < pagination.pages,
  };
};
