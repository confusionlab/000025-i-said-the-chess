'use client';

import React, { useState } from 'react';
import { useQuery } from 'convex/react';
import { Id } from '@/convex/_generated/dataModel';

import { api } from '@/convex/_generated/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface AssetDrawerProps {
  onAssetSelect: (assetId: Id<'assets'>) => void;
  trigger?: React.ReactNode;
  selectedAssetId?: Id<'assets'> | null;
  open?: boolean;
  onClose?: () => void;
}

interface AssetItemProps {
  asset: {
    _id: Id<'assets'>;
    url: string;
    thumb_128_url?: string;
    thumb_256_url?: string;
    original_name?: string;
    mime?: string;
  };
  isSelected: boolean;
  onSelect: () => void;
}

const AssetItem: React.FC<AssetItemProps> = ({
  asset,
  isSelected,
  onSelect,
}) => {
  const imageUrl = asset.thumb_128_url || asset.thumb_256_url || asset.url;
  const backgroundCircle = '/assets/circle-w.png'; // Default to white circle

  return (
    <div
      onClick={onSelect}
      className={`cursor-pointer p-2 w-24 h-24 relative group transition-all duration-200 ${
        isSelected
          ? 'ring-2 ring-blue-500 ring-offset-2'
          : 'hover:ring-1 hover:ring-gray-300'
      }`}
    >
      <div className="w-full h-full relative flex items-center justify-center">
        {/* Background circle - 100% of square wrapper */}
        <img
          src={backgroundCircle}
          alt=""
          className="w-full h-full object-contain absolute inset-0 rounded-full"
        />
        {/* Asset image - 90% of square wrapper */}
        <img
          src={imageUrl}
          alt={asset.original_name || 'Asset'}
          className="w-[90%] h-[90%] object-contain rounded-full relative z-10"
          onError={e => {
            // Fallback to question mark if image fails to load
            const target = e.target as HTMLImageElement;
            target.style.display = 'none';
            const parent = target.parentElement;
            if (parent) {
              const fallback = document.createElement('span');
              fallback.className =
                'text-gray-400 relative z-10 w-[90%] h-[90%] flex items-center justify-center text-2xl';
              fallback.textContent = '?';
              parent.appendChild(fallback);
            }
          }}
        />
      </div>

      {/* Selection indicator */}
      {isSelected && (
        <div className="absolute -top-1 -right-1 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
          <span className="text-white text-xs font-bold">✓</span>
        </div>
      )}

      {/* Asset name tooltip */}
      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-20">
        {asset.original_name || 'Unnamed Asset'}
      </div>
    </div>
  );
};

const AssetDrawer: React.FC<AssetDrawerProps> = ({
  onAssetSelect,
  trigger,
  selectedAssetId,
  open: controlledOpen,
  onClose,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const assets = useQuery(api.assets.list, {});

  // Use controlled open state if provided, otherwise use internal state
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  // Debug logging
  console.log('AssetDrawer render:', {
    controlledOpen,
    isOpen,
    onClose: !!onClose,
  });

  const handleOpenChange = (newOpen: boolean) => {
    console.log('AssetDrawer handleOpenChange:', {
      newOpen,
      controlledOpen,
      onClose: !!onClose,
    });
    if (controlledOpen !== undefined) {
      // Controlled mode - use onClose
      if (!newOpen && onClose) {
        onClose();
      }
    } else {
      // Uncontrolled mode - use internal state
      setInternalOpen(newOpen);
    }
  };

  const handleAssetSelect = (assetId: Id<'assets'>) => {
    onAssetSelect(assetId);
    handleOpenChange(false);
  };

  const defaultTrigger = (
    <Button variant="outline" className="w-full">
      {selectedAssetId ? 'Change Asset' : 'Select Asset'}
    </Button>
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle>Select Asset</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          {assets && assets.length > 0 ? (
            <div className="grid grid-cols-6 gap-4 p-4">
              {assets.map(asset => (
                <AssetItem
                  key={asset._id}
                  asset={asset}
                  isSelected={selectedAssetId === asset._id}
                  onSelect={() => handleAssetSelect(asset._id)}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <div className="text-6xl mb-4">📁</div>
              <p className="text-lg font-medium">No assets available</p>
              <p className="text-sm">Upload some assets to get started</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AssetDrawer;
