'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback, useEffect } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { ProcessedAsset } from '@/lib/assetManager';
import { TintingOptions } from '@/lib/tintingEngine';

import AssetUploader from './AssetUploader';
import EffectsTab from './EffectsTab';
import PiecesLibraryDrawer from './PiecesLibraryDrawer';

// Direction constants for infinite rays
// [up, down, left, right, up-left, up-right, down-left, down-right]
const DIRECTION_NAMES = [
  'Up',
  'Down',
  'Left',
  'Right',
  'Up-Left',
  'Up-Right',
  'Down-Left',
  'Down-Right',
];

interface PieceBuilderProps {
  pieceId?: Id<'piece_types'> | null;
  onClose: () => void;
  onSave: () => void;
}

interface MovementPattern {
  pattern: number[][];
  infiniteRays: boolean[]; // 8-element array for each direction: [up, down, left, right, up-left, up-right, down-left, down-right]
  canJump: boolean;
  firstMove?: number[][];
  captureMove?: number[][];
}

const PieceBuilder: React.FC<PieceBuilderProps> = ({
  pieceId,
  onClose,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<'movement' | 'art' | 'effects' | 'promotion'>(
    'movement'
  );
  const [name, setName] = useState('');
  const [isKing, setIsKing] = useState(false);
  const [movement, setMovement] = useState<MovementPattern>({
    pattern: Array(5)
      .fill(null)
      .map(() => Array(5).fill(0)),
    infiniteRays: Array(8).fill(false), // 8 directions: [up, down, left, right, up-left, up-right, down-left, down-right]
    canJump: false,
  });
  const [effectTriggers, setEffectTriggers] = useState<string[]>([]);
  const [artAssetId, setArtAssetId] = useState<Id<'assets'> | undefined>();
  const [selectedAsset, setSelectedAsset] = useState<ProcessedAsset | null>(
    null
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [tintingOptions, setTintingOptions] = useState<TintingOptions>({
    mode: 'overlay',
    intensity: 0.7,
    preserveAlpha: true,
    preserveSaturation: false,
  });
  const [canPromote, setCanPromote] = useState(false);
  const [promotionOptions, setPromotionOptions] = useState<Id<'piece_types'>[]>([]);
  const [showPromotionDrawer, setShowPromotionDrawer] = useState(false);

  const existingPiece = useQuery(
    api.pieces.get,
    pieceId ? { id: pieceId } : 'skip'
  );
  const existingAsset = useQuery(
    api.assets.get,
    artAssetId ? { id: artAssetId } : 'skip'
  );
  const createPiece = useMutation(api.pieces.create);
  const updatePiece = useMutation(api.pieces.update);
  const generateUploadUrl = useMutation(api.assets.generateUploadUrl);
  const saveStorageId = useMutation(api.assets.saveStorageId);

  // Load existing piece data
  useEffect(() => {
    if (existingPiece) {
      setName(existingPiece.name);
      setIsKing(existingPiece.is_king);

      // Handle migration from boolean infiniteRays to array
      const movementData = existingPiece.movement;
      const infiniteRaysArray = Array.isArray(movementData.infiniteRays)
        ? movementData.infiniteRays
        : Array(8).fill(movementData.infiniteRays); // Migrate boolean to array

      setMovement({
        ...movementData,
        infiniteRays: infiniteRaysArray,
      });

      setEffectTriggers(existingPiece.effect_triggers);
      setArtAssetId(existingPiece.art_asset_id);
      setCanPromote(existingPiece.can_promote || false);
      setPromotionOptions(existingPiece.promotion_options || []);
    }
  }, [existingPiece]);

  const toggleSquare = useCallback((row: number, col: number) => {
    setMovement(prev => ({
      ...prev,
      pattern: prev.pattern.map((patternRow, rowIndex) =>
        patternRow.map((cell, colIndex) =>
          rowIndex === row && colIndex === col ? (cell === 1 ? 0 : 1) : cell
        )
      ),
    }));
  }, []);

  const toggleFirstMoveSquare = useCallback((row: number, col: number) => {
    setMovement(prev => {
      const firstMove =
        prev.firstMove ||
        Array(5)
          .fill(null)
          .map(() => Array(5).fill(0));
      const newFirstMove = firstMove.map((patternRow, rowIndex) =>
        patternRow.map((cell, colIndex) =>
          rowIndex === row && colIndex === col ? (cell === 1 ? 0 : 1) : cell
        )
      );

      return {
        ...prev,
        firstMove: newFirstMove,
      };
    });
  }, []);

  const toggleCaptureMoveSquare = useCallback((row: number, col: number) => {
    setMovement(prev => {
      const captureMove =
        prev.captureMove ||
        Array(5)
          .fill(null)
          .map(() => Array(5).fill(0));
      const newCaptureMove = captureMove.map((patternRow, rowIndex) =>
        patternRow.map((cell, colIndex) =>
          rowIndex === row && colIndex === col ? (cell === 1 ? 0 : 1) : cell
        )
      );

      return {
        ...prev,
        captureMove: newCaptureMove,
      };
    });
  }, []);

  const handleAssetUpload = useCallback(
    async (asset: ProcessedAsset) => {
      setUploadError(null);
      setSelectedAsset(asset);
      setIsUploading(true);

      try {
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
          ...(asset.metadata.width !== undefined && {
            width: asset.metadata.width,
          }),
          ...(asset.metadata.height !== undefined && {
            height: asset.metadata.height,
          }),
          contentHash: asset.metadata.contentHash,
          originalName: asset.metadata.originalName,
          fileSize: asset.metadata.fileSize,
          metadata: asset.metadata,
        });

        console.log('Asset uploaded successfully, ID:', assetId);
        setArtAssetId(assetId);
        setIsUploading(false);
      } catch (error) {
        console.error('Error uploading asset:', error);
        setUploadError('Failed to upload asset. Please try again.');
        setIsUploading(false);
      }
    },
    [generateUploadUrl, saveStorageId]
  );

  const handleAssetError = useCallback((error: string) => {
    setUploadError(error);
  }, []);

  const handleSave = async () => {
    if (!name.trim()) {
      alert('Please enter a piece name');
      return;
    }

    if (isUploading) {
      alert(
        'Please wait for the image upload to complete before saving the piece.'
      );
      return;
    }

    try {
      const pieceData = {
        name: name.trim(),
        movement,
        ...(artAssetId !== undefined && { art_asset_id: artAssetId }),
        effect_triggers: effectTriggers,
        is_king: isKing,
        can_promote: canPromote,
        ...(canPromote && promotionOptions.length > 0 && { promotion_options: promotionOptions }),
      };

      console.log('Saving piece with data:', pieceData);
      console.log('Current artAssetId:', artAssetId);

      if (pieceId) {
        await updatePiece({ id: pieceId, ...pieceData });
      } else {
        await createPiece(pieceData);
      }

      onSave();
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Failed to save piece:', error);
      alert('Failed to save piece. Please try again.');
    }
  };

  const renderMovementGrid = (
    pattern: number[][],
    onToggle: (row: number, col: number) => void,
    title: string
  ) => (
    <div>
      <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        {title}
      </h4>
      <div className="grid grid-cols-5 gap-1 w-40 h-40 bg-gray-100 dark:bg-gray-700 p-2 rounded-lg">
        {pattern.map((row, rowIndex) =>
          row.map((cell, colIndex) => (
            <button
              key={`${rowIndex}-${colIndex}`}
              onClick={() => onToggle(rowIndex, colIndex)}
              className={`w-7 h-7 rounded-sm border border-gray-300 dark:border-gray-600 transition-colors ${
                cell === 1
                  ? 'bg-amber-500 dark:bg-amber-600 hover:bg-amber-600 dark:hover:bg-amber-700'
                  : 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
              title={
                cell === 1
                  ? 'Can move here (click to remove)'
                  : 'Cannot move here (click to add)'
              }
            />
          ))
        )}
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
        Center square (2,2) represents the piece position
      </p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Back to pieces library"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
          <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200">
            {pieceId ? 'Edit Piece' : 'Create New Piece'}
          </h2>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isUploading}
            className={`px-4 py-2 rounded-lg transition-colors font-medium ${
              isUploading
                ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                : 'bg-amber-600 hover:bg-amber-700 text-white'
            }`}
          >
            {isUploading
              ? 'Uploading Image...'
              : pieceId
                ? 'Update Piece'
                : 'Create Piece'}
          </button>
        </div>
      </div>

      {/* Basic Info */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
          Basic Information
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Piece Name
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Enter piece name"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isKing"
              checked={isKing}
              onChange={e => setIsKing(e.target.checked)}
              className="w-4 h-4 text-amber-600 bg-gray-100 border-gray-300 rounded focus:ring-amber-500 dark:focus:ring-amber-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
            />
            <label
              htmlFor="isKing"
              className="text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              This is a king piece (can be captured to end the game)
            </label>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'movement', label: 'Movement' },
              { id: 'art', label: 'Artwork' },
              { id: 'effects', label: 'Effects' },
              { id: 'promotion', label: 'Promotion' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() =>
                  setActiveTab(tab.id as 'movement' | 'art' | 'effects' | 'promotion')
                }
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Movement Tab */}
          {activeTab === 'movement' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* 5x5 Pattern */}
                <div className="space-y-4">
                  <div>
                    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                      5x5 Movement Pattern
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                      Define where this piece can move on a 5x5 grid. The center
                      square (middle) represents the piece's position.
                    </p>
                  </div>

                  {renderMovementGrid(
                    movement.pattern,
                    toggleSquare,
                    'Normal Movement'
                  )}

                  {movement.firstMove && (
                    <div className="mt-6">
                      {renderMovementGrid(
                        movement.firstMove,
                        toggleFirstMoveSquare,
                        'First Move Only'
                      )}
                    </div>
                  )}

                  {movement.captureMove && (
                    <div className="mt-6">
                      {renderMovementGrid(
                        movement.captureMove,
                        toggleCaptureMoveSquare,
                        'Capture Pattern'
                      )}
                    </div>
                  )}
                </div>

                {/* Movement Options */}
                <div className="space-y-6">
                  <div>
                    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                      Movement Options
                    </h4>

                    <div className="space-y-4">
                      <div className="space-y-3">
                        <div>
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Infinite Rays
                          </label>
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            Select directions where the piece can move
                            indefinitely until blocked
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {DIRECTION_NAMES.map((directionName, index) => (
                            <div
                              key={index}
                              className="flex items-center space-x-2"
                            >
                              <input
                                type="checkbox"
                                id={`infinite-ray-${index}`}
                                checked={movement.infiniteRays[index]}
                                onChange={e => {
                                  const newInfiniteRays = [
                                    ...movement.infiniteRays,
                                  ];
                                  newInfiniteRays[index] = e.target.checked;
                                  setMovement(prev => ({
                                    ...prev,
                                    infiniteRays: newInfiniteRays,
                                  }));
                                }}
                                className="w-4 h-4 text-amber-600 bg-gray-100 border-gray-300 rounded focus:ring-amber-500 dark:focus:ring-amber-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                              />
                              <label
                                htmlFor={`infinite-ray-${index}`}
                                className="text-xs text-gray-600 dark:text-gray-400"
                              >
                                {directionName}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Can Jump
                          </label>
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            Can move over other pieces without being blocked
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={movement.canJump}
                          onChange={e =>
                            setMovement(prev => ({
                              ...prev,
                              canJump: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 text-amber-600 bg-gray-100 border-gray-300 rounded focus:ring-amber-500 dark:focus:ring-amber-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Special First Move
                          </label>
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            Has different movement options for the first move
                            only
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={!!movement.firstMove}
                          onChange={e =>
                            setMovement(prev => ({
                              ...prev,
                              ...(e.target.checked
                                ? {
                                    firstMove: Array(5)
                                      .fill(0)
                                      .map(() => Array(5).fill(0)),
                                  }
                                : {}),
                            }))
                          }
                          className="w-4 h-4 text-amber-600 bg-gray-100 border-gray-300 rounded focus:ring-amber-500 dark:focus:ring-amber-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Special Capture Pattern
                          </label>
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            Has different movement pattern for capturing pieces
                            (separate from normal movement)
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={!!movement.captureMove}
                          onChange={e =>
                            setMovement(prev => ({
                              ...prev,
                              ...(e.target.checked
                                ? {
                                    captureMove: Array(5)
                                      .fill(0)
                                      .map(() => Array(5).fill(0)),
                                  }
                                : { captureMove: undefined }),
                            }))
                          }
                          className="w-4 h-4 text-amber-600 bg-gray-100 border-gray-300 rounded focus:ring-amber-500 dark:focus:ring-amber-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Preview */}
                  <div>
                    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
                      Preview
                    </h4>
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                      <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                        <p>
                          <strong>Pattern:</strong>{' '}
                          {movement.pattern.some(row =>
                            row.some(cell => cell === 1)
                          )
                            ? 'Defined'
                            : 'None'}
                        </p>
                        <p>
                          <strong>Infinite Rays:</strong>{' '}
                          {movement.infiniteRays.some(ray => ray)
                            ? movement.infiniteRays
                                .map((ray, index) =>
                                  ray ? DIRECTION_NAMES[index] : null
                                )
                                .filter(Boolean)
                                .join(', ')
                            : 'None'}
                        </p>
                        <p>
                          <strong>Can Jump:</strong>{' '}
                          {movement.canJump ? 'Yes' : 'No'}
                        </p>
                        <p>
                          <strong>First Move:</strong>{' '}
                          {movement.firstMove ? 'Special' : 'Normal'}
                        </p>
                        <p>
                          <strong>Capture Pattern:</strong>{' '}
                          {movement.captureMove
                            ? 'Special'
                            : 'Same as Movement'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Art Tab */}
          {activeTab === 'art' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  Piece Artwork
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Upload custom artwork for your piece. Supports PNG and SVG
                  formats with automatic thumbnail generation.
                </p>
              </div>

              {/* Current Asset Display */}
              {existingAsset && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-white dark:bg-gray-700 rounded-lg flex items-center justify-center">
                      {existingAsset.thumb_128_url ? (
                        <img
                          src={existingAsset.thumb_128_url}
                          alt="Piece artwork"
                          className="w-full h-full object-contain rounded"
                        />
                      ) : (
                        <span className="text-2xl">{isKing ? '♔' : '♟️'}</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <h5 className="font-medium text-green-900 dark:text-green-100">
                        Current Artwork
                      </h5>
                      <p className="text-sm text-green-700 dark:text-green-300">
                        {existingAsset.original_name || 'Custom artwork'}
                        {existingAsset.width &&
                          existingAsset.height &&
                          ` (${existingAsset.width}×${existingAsset.height})`}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Asset Uploader */}
              <div className="space-y-4">
                <h5 className="font-medium text-gray-900 dark:text-gray-100">
                  {existingAsset ? 'Upload New Artwork' : 'Upload Artwork'}
                </h5>

                {isUploading && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                      <p className="text-sm text-blue-700 dark:text-blue-300">
                        Uploading image and generating thumbnails...
                      </p>
                    </div>
                  </div>
                )}

                <AssetUploader
                  onUpload={handleAssetUpload}
                  onError={handleAssetError}
                  maxFileSize={5 * 1024 * 1024} // 5MB
                  allowedMimeTypes={['image/png', 'image/svg+xml']}
                  maxWidth={512}
                  maxHeight={512}
                  className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg"
                />

                {uploadError && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                    <p className="text-sm text-red-700 dark:text-red-300">
                      {uploadError}
                    </p>
                  </div>
                )}

                {selectedAsset && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <h6 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                      Upload Preview
                    </h6>
                    <div className="grid grid-cols-2 gap-4">
                      {selectedAsset.thumbnails.map((thumb, index) => (
                        <div key={index} className="space-y-2">
                          <div className="w-full h-20 bg-white dark:bg-gray-700 rounded border flex items-center justify-center">
                            <img
                              src={thumb.dataUrl}
                              alt={`Thumbnail ${thumb.size.width}x${thumb.size.height}`}
                              className="max-w-full max-h-full object-contain"
                            />
                          </div>
                          <p className="text-xs text-center text-blue-700 dark:text-blue-300">
                            {thumb.size.width}×{thumb.size.height}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Tinting Controls */}
              <div className="space-y-4">
                <h5 className="font-medium text-gray-900 dark:text-gray-100">
                  Piece Tinting (Optional)
                </h5>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Apply color tinting to your piece artwork for team
                  identification or visual effects.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Tinting Mode
                    </label>
                    <select
                      value={tintingOptions.mode}
                      onChange={e =>
                        setTintingOptions(prev => ({
                          ...prev,
                          mode: e.target.value as NonNullable<
                            TintingOptions['mode']
                          >,
                        }))
                      }
                      className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    >
                      <option value="overlay">Overlay</option>
                      <option value="multiply">Multiply</option>
                      <option value="screen">Screen</option>
                      <option value="soft-light">Soft Light</option>
                      <option value="hard-light">Hard Light</option>
                      <option value="color-dodge">Color Dodge</option>
                      <option value="color-burn">Color Burn</option>
                      <option value="darken">Darken</option>
                      <option value="lighten">Lighten</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Intensity:{' '}
                      {Math.round((tintingOptions.intensity || 0.7) * 100)}%
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={tintingOptions.intensity || 0.7}
                      onChange={e =>
                        setTintingOptions(prev => ({
                          ...prev,
                          intensity: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={tintingOptions.preserveAlpha || true}
                      onChange={e =>
                        setTintingOptions(prev => ({
                          ...prev,
                          preserveAlpha: e.target.checked,
                        }))
                      }
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      Preserve Alpha (transparency)
                    </span>
                  </label>

                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={tintingOptions.preserveSaturation || false}
                      onChange={e =>
                        setTintingOptions(prev => ({
                          ...prev,
                          preserveSaturation: e.target.checked,
                        }))
                      }
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      Preserve Saturation
                    </span>
                  </label>
                </div>
              </div>

              {/* Default Piece Symbol */}
              {!existingAsset && (
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6 text-center">
                  <div className="w-24 h-24 bg-white dark:bg-gray-600 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <span className="text-4xl">{isKing ? '♔' : '♟️'}</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Default piece symbol will be used if no custom artwork is
                    uploaded
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Effects Tab */}
          {activeTab === 'effects' && (
            <EffectsTab
              selectedEffects={effectTriggers}
              onEffectsChange={setEffectTriggers}
            />
          )}

          {/* Promotion Tab */}
          {activeTab === 'promotion' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  Piece Promotion Settings
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
                  Configure whether this piece can promote when it reaches the opposite side of the board,
                  and which pieces it can promote to.
                </p>
              </div>

              <div className="space-y-6">
                {/* Can Promote Toggle */}
                <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Can Promote
                    </label>
                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                      Allow this piece to promote when reaching the opposite side of the board
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={canPromote}
                    onChange={e => {
                      setCanPromote(e.target.checked);
                      if (!e.target.checked) {
                        setPromotionOptions([]);
                      }
                    }}
                    className="w-4 h-4 text-amber-600 bg-gray-100 border-gray-300 rounded focus:ring-amber-500 dark:focus:ring-amber-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                  />
                </div>

                {/* Promotion Options */}
                {canPromote && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Promotion Options
                        </label>
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                          Choose which pieces this piece can promote to
                        </p>
                      </div>
                      <button
                        onClick={() => setShowPromotionDrawer(true)}
                        className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-colors font-medium text-sm"
                      >
                        {promotionOptions.length > 0
                          ? `Edit Options (${promotionOptions.length})`
                          : 'Select Pieces'}
                      </button>
                    </div>

                    {/* Selected Options Preview */}
                    {promotionOptions.length > 0 && (
                      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                        <h5 className="font-medium text-green-900 dark:text-green-100 mb-2">
                          Selected Promotion Pieces ({promotionOptions.length})
                        </h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {promotionOptions.map(pieceId => {
                            // We'll need to get the piece name from the pieces list
                            // For now, just show the ID
                            return (
                              <div
                                key={pieceId}
                                className="flex items-center gap-2 bg-white dark:bg-gray-700 rounded px-3 py-2 text-sm"
                              >
                                <span className="text-gray-600 dark:text-gray-400">
                                  {pieceId.slice(-8)}
                                </span>
                                <button
                                  onClick={() => {
                                    setPromotionOptions(prev =>
                                      prev.filter(id => id !== pieceId)
                                    );
                                  }}
                                  className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                >
                                  ×
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {promotionOptions.length === 0 && (
                      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                        <p className="text-sm text-yellow-700 dark:text-yellow-300">
                          No promotion pieces selected. Click "Select Pieces" to choose which pieces
                          this piece can promote to when reaching the opposite side.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Pieces Library Drawer */}
      <PiecesLibraryDrawer
        isOpen={showPromotionDrawer}
        onClose={() => setShowPromotionDrawer(false)}
        selectedPieces={promotionOptions}
        onSelectionChange={setPromotionOptions}
        title="Select Promotion Pieces"
        description="Choose which pieces this piece can promote to when reaching the opposite side of the board."
      />
    </div>
  );
};

export default PieceBuilder;
