'use client';

import React, { useState, useCallback, useRef, useMemo } from 'react';
import { useQuery, useMutation } from 'convex/react';
import { Id } from '@/convex/_generated/dataModel';

import { api } from '@/convex/_generated/api';
import { useCachedAssets } from '@/hooks/useLibraryState';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogOverlay,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ProcessedAsset, AssetManager } from '@/lib/assetManager';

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
      className={`group relative h-24 w-24 cursor-pointer p-2 transition-all duration-200 ${
        isSelected
          ? 'ring-2 ring-blue-500 ring-offset-2'
          : 'hover:ring-1 hover:ring-gray-300'
      }`}
    >
      <div className="relative flex h-full w-full items-center justify-center">
        {/* Background circle - 100% of square wrapper */}
        <img
          src={backgroundCircle}
          alt=""
          className="absolute inset-0 h-full w-full rounded-full object-contain"
        />
        {/* Asset image - 90% of square wrapper */}
        <img
          src={imageUrl}
          alt={asset.original_name || 'Asset'}
          className="relative z-10 h-[90%] w-[90%] rounded-full object-contain"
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
        <div className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-blue-500">
          <span className="text-xs font-bold text-white">✓</span>
        </div>
      )}

      {/* Asset name tooltip */}
      <div className="absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 transform rounded bg-gray-800 px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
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
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { assets } = useCachedAssets();
  const generateUploadUrl = useMutation(api.assets.generateUploadUrl);
  const saveStorageId = useMutation(api.assets.saveStorageId);

  const assetManager = useMemo(
    () =>
      new AssetManager({
        maxFileSize: 5 * 1024 * 1024, // 5MB
        allowedMimeTypes: ['image/png', 'image/svg+xml'],
        maxWidth: 2048,
        maxHeight: 2048,
        generateThumbnails: true,
        thumbnailSizes: [
          { width: 256, height: 256 },
          { width: 128, height: 128 },
        ],
      }),
    []
  );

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

  const handleAssetUpload = useCallback(
    async (asset: ProcessedAsset) => {
      try {
        setIsUploading(true);

        // Get upload URLs from Convex
        const uploadUrl = await generateUploadUrl();
        const thumb256UploadUrl = asset.thumbnails.find(
          t => t.size.width === 256
        )?.dataUrl
          ? await generateUploadUrl()
          : null;

        const thumb128UploadUrl = asset.thumbnails.find(
          t => t.size.width === 128
        )?.dataUrl
          ? await generateUploadUrl()
          : null;

        // Convert blob URL to file for upload
        const fileResponse = await fetch(asset.url);
        const fileBlob = await fileResponse.blob();
        const file = new File([fileBlob], asset.metadata.originalName, {
          type: asset.metadata.mimeType,
        });

        // Upload main file
        const mainUploadResult = await fetch(uploadUrl, {
          method: 'POST',
          headers: { 'Content-Type': file.type },
          body: file,
        });
        const mainStorageIdResponse = await mainUploadResult.json();
        const mainStorageId = mainStorageIdResponse.storageId;

        // Upload thumbnails
        let thumb256StorageId = null;
        let thumb128StorageId = null;

        if (
          thumb256UploadUrl &&
          asset.thumbnails.find(t => t.size.width === 256)?.dataUrl
        ) {
          const thumb256DataUrl = asset.thumbnails.find(
            t => t.size.width === 256
          )!.dataUrl!;
          const thumb256Response = await fetch(thumb256DataUrl);
          const thumb256Blob = await thumb256Response.blob();
          const thumb256UploadResult = await fetch(thumb256UploadUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'image/png' },
            body: thumb256Blob,
          });
          const thumb256StorageIdResponse = await thumb256UploadResult.json();
          thumb256StorageId = thumb256StorageIdResponse.storageId;
        }

        if (
          thumb128UploadUrl &&
          asset.thumbnails.find(t => t.size.width === 128)?.dataUrl
        ) {
          const thumb128DataUrl = asset.thumbnails.find(
            t => t.size.width === 128
          )!.dataUrl!;
          const thumb128Response = await fetch(thumb128DataUrl);
          const thumb128Blob = await thumb128Response.blob();
          const thumb128UploadResult = await fetch(thumb128UploadUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'image/png' },
            body: thumb128Blob,
          });
          const thumb128StorageIdResponse = await thumb128UploadResult.json();
          thumb128StorageId = thumb128StorageIdResponse.storageId;
        }

        // Save storage IDs to database
        const assetId = await saveStorageId({
          storageId: mainStorageId,
          thumb256StorageId,
          thumb128StorageId,
          mime: asset.metadata.mimeType,
          originalName: asset.metadata.originalName,
        });

        // Auto-select the newly uploaded asset
        onAssetSelect(assetId);
        handleOpenChange(false);
      } catch (error) {
        console.error('Failed to upload asset:', error);
        alert('Failed to upload asset. Please try again.');
      } finally {
        setIsUploading(false);
      }
    },
    [generateUploadUrl, saveStorageId, onAssetSelect, handleOpenChange]
  );

  const handleFileInputChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      const file = files[0];
      if (!file) return;

      try {
        setIsUploading(true);

        // Validate file
        const validation = assetManager.validateFile(file);
        if (!validation.valid) {
          throw new Error(validation.error);
        }

        // Process file
        const processedAsset = await assetManager.processFile(file);

        // Upload the processed asset
        await handleAssetUpload(processedAsset);
      } catch (error) {
        console.error('Failed to process file:', error);
        alert(
          error instanceof Error ? error.message : 'Failed to process file'
        );
      } finally {
        setIsUploading(false);
        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    },
    [assetManager, handleAssetUpload]
  );

  const handleUploadClick = useCallback(() => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  }, []);

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogOverlay className="bg-black/80" />
      <DialogContent className="bg-paper max-h-[80vh] max-w-4xl overflow-hidden">
        <DialogHeader>
          <div className="flex items-center justify-between pr-8">
            <DialogTitle>Select Asset</DialogTitle>
            <div className="flex items-center gap-2">
              {isUploading && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-blue-500"></div>
                  Uploading...
                </div>
              )}
              <Button
                onClick={handleUploadClick}
                disabled={isUploading}
                variant="outline"
                size="sm"
              >
                Upload Drawing
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/svg+xml"
                onChange={handleFileInputChange}
                className="hidden"
              />
            </div>
          </div>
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
              <div className="mb-4 text-6xl">📁</div>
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
