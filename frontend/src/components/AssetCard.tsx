import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { HeartIcon, EyeIcon, ShareIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { AssetType } from '@/utils/constants';
import { formatCurrency, formatNumber } from '@/utils/helpers';

interface AssetCardProps {
  asset: {
    _id: string;
    name: string;
    description: string;
    image: {
      url: string;
      ipfsHash: string;
      thumbnail?: string;
    };
    type: AssetType;
    owner: {
      username: string;
      avatar: string;
    };
    creator: {
      username: string;
      avatar: string;
    };
    metadata: {
      properties: {
        rarity: number;
        value: number;
      };
    };
    market: {
      isListed: boolean;
      price: number;
      currency: string;
    };
    stats: {
      views: number;
      favorites: number;
    };
    tags: string[];
    isFavorite?: boolean;
  };
  onToggleFavorite?: (assetId: string) => void;
  className?: string;
}

const AssetCard: React.FC<AssetCardProps> = ({
  asset,
  onToggleFavorite,
  className = ''
}) => {
  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleFavorite?.(asset._id);
  };

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (navigator.share) {
      navigator.share({
        title: asset.name,
        text: asset.description,
        url: `${window.location.origin}/assets/${asset._id}`
      });
    } else {
      navigator.clipboard.writeText(`${window.location.origin}/assets/${asset._id}`);
    }
  };

  return (
    <Link href={`/assets/${asset._id}`}>
      <div className={`bg-white rounded-lg shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer group ${className}`}>
        {/* Image */}
        <div className="relative aspect-square rounded-t-lg overflow-hidden">
          <Image
            src={asset.image.url || asset.image.thumbnail || '/images/placeholder.png'}
            alt={asset.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = '/images/placeholder.png';
            }}
          />
          
          {/* Overlay */}
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300" />
          
          {/* Action buttons */}
          <div className="absolute top-3 right-3 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <button
              onClick={handleToggleFavorite}
              className="p-2 bg-white bg-opacity-90 rounded-full hover:bg-opacity-100 transition-all duration-200"
            >
              {asset.isFavorite ? (
                <HeartSolidIcon className="h-4 w-4 text-red-500" />
              ) : (
                <HeartIcon className="h-4 w-4 text-gray-600" />
              )}
            </button>
            
            <button
              onClick={handleShare}
              className="p-2 bg-white bg-opacity-90 rounded-full hover:bg-opacity-100 transition-all duration-200"
            >
              <ShareIcon className="h-4 w-4 text-gray-600" />
            </button>
          </div>

          {/* Asset type badge */}
          <div className="absolute top-3 left-3">
            <span className="px-2 py-1 bg-primary-500 text-white text-xs font-medium rounded-full">
              {asset.type}
            </span>
          </div>

          {/* Rarity indicator */}
          {asset.metadata.properties.rarity >= 75 && (
            <div className="absolute bottom-3 left-3">
              <span className="px-2 py-1 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs font-bold rounded-full">
                {asset.metadata.properties.rarity >= 90 ? 'LEGENDARY' : 
                 asset.metadata.properties.rarity >= 85 ? 'EPIC' : 'RARE'}
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Title and description */}
          <h3 className="font-semibold text-gray-900 truncate group-hover:text-primary-600 transition-colors">
            {asset.name}
          </h3>
          <p className="text-sm text-gray-600 mt-1 line-clamp-2">
            {asset.description}
          </p>

          {/* Creator info */}
          <div className="flex items-center mt-3 space-x-2">
            <div className="w-6 h-6 rounded-full overflow-hidden bg-gray-200">
              {asset.creator.avatar && (
                <Image
                  src={asset.creator.avatar}
                  alt={asset.creator.username}
                  width={24}
                  height={24}
                  className="object-cover"
                />
              )}
            </div>
            <span className="text-xs text-gray-500">by {asset.creator.username}</span>
          </div>

          {/* Stats */}
          <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-1">
                <EyeIcon className="h-3 w-3" />
                <span>{formatNumber(asset.stats.views)}</span>
              </div>
              <div className="flex items-center space-x-1">
                <HeartIcon className="h-3 w-3" />
                <span>{formatNumber(asset.stats.favorites)}</span>
              </div>
            </div>
            
            {/* Price */}
            {asset.market.isListed && (
              <div className="font-semibold text-primary-600">
                {formatCurrency(asset.market.price, asset.market.currency)}
              </div>
            )}
          </div>

          {/* Tags */}
          {asset.tags && asset.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {asset.tags.slice(0, 3).map((tag, index) => (
                <span
                  key={index}
                  className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full"
                >
                  #{tag}
                </span>
              ))}
              {asset.tags.length > 3 && (
                <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                  +{asset.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
};

export default AssetCard;
