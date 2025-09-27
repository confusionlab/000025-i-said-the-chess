/**
 * Asset Uploader Component: Handles file uploads with validation and preview
 *
 * Features:
 * - Drag and drop file upload
 * - File validation (size, type, dimensions)
 * - Preview with thumbnails
 * - Content hash deduplication
 * - Progress indication
 * - Error handling
 */

'use client';

import React, { useCallback, useState, useRef, useMemo } from 'react';
import Icon from '@/components/Icon';

import {
  AssetManager,
  ProcessedAsset,
  ThumbnailInfo,
} from '@/lib/assetManager';

export interface AssetUploaderProps {
  onUpload?: (asset: ProcessedAsset) => void;
  onError?: (error: string) => void;
  maxFileSize?: number;
  allowedMimeTypes?: string[];
  maxWidth?: number;
  maxHeight?: number;
  multiple?: boolean;
  className?: string;
  disabled?: boolean;
}

interface UploadState {
  isDragging: boolean;
  isUploading: boolean;
  progress: number;
  error: string | null;
  preview: ProcessedAsset | null;
}

const AssetUploader: React.FC<AssetUploaderProps> = ({
  onUpload,
  onError,
  maxFileSize = 5 * 1024 * 1024, // 5MB
  allowedMimeTypes = ['image/png', 'image/svg+xml'],
  maxWidth = 2048,
  maxHeight = 2048,
  multiple = false,
  className = '',
  disabled = false,
}) => {
  const [uploadState, setUploadState] = useState<UploadState>({
    isDragging: false,
    isUploading: false,
    progress: 0,
    error: null,
    preview: null,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);

  const assetManager = useMemo(
    () =>
      new AssetManager({
        maxFileSize,
        allowedMimeTypes,
        maxWidth,
        maxHeight,
        generateThumbnails: true,
        thumbnailSizes: [
          { width: 256, height: 256 },
          { width: 128, height: 128 },
        ],
      }),
    [maxFileSize, allowedMimeTypes, maxWidth, maxHeight]
  );

  const handleFile = useCallback(
    async (files: FileList) => {
      if (disabled || files.length === 0) return;

      const file = files[0]; // Handle single file for now
      if (!file) return;

      setUploadState(prev => ({
        ...prev,
        isUploading: true,
        progress: 0,
        error: null,
        preview: null,
      }));

      try {
        // Validate file
        const validation = assetManager.validateFile(file);
        if (!validation.valid) {
          throw new Error(validation.error);
        }

        // Process file
        const processedAsset = await assetManager.processFile(file);

        setUploadState(prev => ({
          ...prev,
          isUploading: false,
          progress: 100,
          preview: processedAsset,
        }));

        onUpload?.(processedAsset);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Upload failed';
        setUploadState(prev => ({
          ...prev,
          isUploading: false,
          progress: 0,
          error: errorMessage,
        }));
        onError?.(errorMessage);
      }
    },
    [assetManager, onUpload, onError, disabled]
  );

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    dragCounterRef.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setUploadState(prev => ({ ...prev, isDragging: true }));
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    dragCounterRef.current--;
    if (dragCounterRef.current === 0) {
      setUploadState(prev => ({ ...prev, isDragging: false }));
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      dragCounterRef.current = 0;
      setUploadState(prev => ({ ...prev, isDragging: false }));

      if (disabled) return;

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        handleFile(files);
      }
    },
    [handleFile, disabled]
  );

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        handleFile(files);
      }
    },
    [handleFile]
  );

  const handleClick = useCallback(() => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  }, [disabled]);

  const clearPreview = useCallback(() => {
    setUploadState(prev => ({
      ...prev,
      preview: null,
      error: null,
      progress: 0,
    }));
  }, []);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const renderThumbnail = (thumbnail: ThumbnailInfo, index: number) => (
    <div key={index} className="relative">
      <img
        src={thumbnail.dataUrl}
        alt={`Thumbnail ${thumbnail.size.width}x${thumbnail.size.height}`}
        className="h-full w-full rounded object-contain"
      />
      <div className="bg-opacity-75 absolute right-1 bottom-1 rounded bg-black px-1 py-0.5 text-xs text-white">
        {thumbnail.size.width}x{thumbnail.size.height}
      </div>
    </div>
  );

  const renderPreview = () => {
    if (!uploadState.preview) return null;

    const { metadata, thumbnails } = uploadState.preview;

    return (
      <div className="mt-4 rounded-lg border bg-gray-50 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h4 className="font-medium text-gray-900">Upload Preview</h4>
          <button
            onClick={clearPreview}
            className="text-gray-500 hover:text-gray-700"
            type="button"
          >
            <Icon name="x" className="h-4 w-4" alt="Close" />
          </button>
        </div>

        <div className="space-y-3">
          {/* File info */}
          <div className="text-sm text-gray-600">
            <div>
              <strong>Name:</strong> {metadata.originalName}
            </div>
            <div>
              <strong>Size:</strong> {formatFileSize(metadata.fileSize)}
            </div>
            <div>
              <strong>Type:</strong> {metadata.mimeType}
            </div>
            {metadata.width && metadata.height && (
              <div>
                <strong>Dimensions:</strong> {metadata.width} ×{' '}
                {metadata.height}
              </div>
            )}
            <div>
              <strong>Hash:</strong> {metadata.contentHash.substring(0, 16)}...
            </div>
          </div>

          {/* Thumbnails */}
          {thumbnails.length > 0 && (
            <div>
              <div className="mb-2 text-sm font-medium text-gray-700">
                Thumbnails:
              </div>
              <div className="grid grid-cols-2 gap-2">
                {thumbnails.map(renderThumbnail)}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const isDragActive = uploadState.isDragging && !disabled;
  const hasError = !!uploadState.error;

  return (
    <div className={`asset-uploader ${className}`}>
      <div
        className={`relative rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
          isDragActive
            ? 'border-blue-500 bg-blue-50'
            : hasError
              ? 'border-red-500 bg-red-50'
              : 'border-gray-300 bg-gray-50'
        } ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:border-gray-400'} `}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={allowedMimeTypes.join(',')}
          multiple={multiple}
          onChange={handleFileInputChange}
          className="hidden"
          disabled={disabled}
        />

        {uploadState.isUploading ? (
          <div className="space-y-2">
            <div className="text-blue-600">Processing file...</div>
            <div className="h-2 w-full rounded-full bg-gray-200">
              <div
                className="h-2 rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${uploadState.progress}%` }}
              />
            </div>
          </div>
        ) : hasError ? (
          <div className="space-y-2">
            <div className="text-red-600">❌ {uploadState.error}</div>
            <button
              onClick={e => {
                e.stopPropagation();
                setUploadState(prev => ({ ...prev, error: null }));
              }}
              className="text-sm text-blue-600 hover:text-blue-800"
              type="button"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-gray-600">
              {isDragActive
                ? 'Drop files here'
                : 'Click to upload or drag and drop'}
            </div>
            <div className="text-sm text-gray-500">
              PNG, SVG up to {formatFileSize(maxFileSize)}
            </div>
            {maxWidth && maxHeight && (
              <div className="text-xs text-gray-400">
                Max dimensions: {maxWidth} × {maxHeight}
              </div>
            )}
          </div>
        )}
      </div>

      {renderPreview()}
    </div>
  );
};

export default AssetUploader;
