'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback, useEffect } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { ProcessedAsset } from '@/lib/assetManager';

import AssetUploader from './AssetUploader';
import EffectsTab from './EffectsTab';
import PiecesLibraryDrawer from './PiecesLibraryDrawer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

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
}

interface PieceMovement {
  baseMovement: MovementPattern;
  specialFirstMovement?: MovementPattern;
  specialCaptureMovement?: MovementPattern;
}

const PieceBuilder: React.FC<PieceBuilderProps> = ({
  pieceId,
  onClose,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<
    'movement' | 'art' | 'effects' | 'promotion'
  >('movement');
  const [name, setName] = useState('');
  const [isKing, setIsKing] = useState(false);
  const [movement, setMovement] = useState<PieceMovement>({
    baseMovement: {
      pattern: Array(5)
        .fill(null)
        .map(() => Array(5).fill(0)),
      infiniteRays: Array(8).fill(false), // 8 directions: [up, down, left, right, up-left, up-right, down-left, down-right]
      canJump: false,
    },
  });
  const [effectTriggers, setEffectTriggers] = useState<string[]>([]);
  const [artAssetId, setArtAssetId] = useState<Id<'assets'> | undefined>();
  const [selectedAsset, setSelectedAsset] = useState<ProcessedAsset | null>(
    null
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [canPromote, setCanPromote] = useState(false);
  const [promotionOptions, setPromotionOptions] = useState<Id<'piece_types'>[]>(
    []
  );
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
  const removePiece = useMutation(api.pieces.remove);
  const duplicatePiece = useMutation(api.pieces.duplicate);
  const generateUploadUrl = useMutation(api.assets.generateUploadUrl);
  const saveStorageId = useMutation(api.assets.saveStorageId);

  // Load existing piece data
  useEffect(() => {
    if (existingPiece) {
      setName(existingPiece.name);
      setIsKing(existingPiece.is_king);

      const movementData = existingPiece.movement;

      // Handle both old and new schema formats
      if (movementData.baseMovement) {
        // New schema format
        setMovement({
          baseMovement: {
            pattern: movementData.baseMovement.pattern,
            infiniteRays: Array.isArray(movementData.baseMovement.infiniteRays)
              ? movementData.baseMovement.infiniteRays
              : Array(8).fill(movementData.baseMovement.infiniteRays),
            canJump: movementData.baseMovement.canJump,
          },
          specialFirstMovement: movementData.specialFirstMovement
            ? {
                pattern: movementData.specialFirstMovement.pattern,
                infiniteRays: Array.isArray(
                  movementData.specialFirstMovement.infiniteRays
                )
                  ? movementData.specialFirstMovement.infiniteRays
                  : Array(8).fill(
                      movementData.specialFirstMovement.infiniteRays
                    ),
                canJump: movementData.specialFirstMovement.canJump,
              }
            : undefined,
          specialCaptureMovement: movementData.specialCaptureMovement
            ? {
                pattern: movementData.specialCaptureMovement.pattern,
                infiniteRays: Array.isArray(
                  movementData.specialCaptureMovement.infiniteRays
                )
                  ? movementData.specialCaptureMovement.infiniteRays
                  : Array(8).fill(
                      movementData.specialCaptureMovement.infiniteRays
                    ),
                canJump: movementData.specialCaptureMovement.canJump,
              }
            : undefined,
        });
      } else {
        // Old schema format - migrate to new format
        const infiniteRaysArray = Array.isArray(
          (movementData as any).infiniteRays
        )
          ? (movementData as any).infiniteRays
          : Array(8).fill((movementData as any).infiniteRays);

        setMovement({
          baseMovement: {
            pattern: (movementData as any).pattern,
            infiniteRays: infiniteRaysArray,
            canJump: (movementData as any).canJump,
          },
          specialFirstMovement: (movementData as any).firstMove
            ? {
                pattern: (movementData as any).firstMove,
                infiniteRays: Array(8).fill(false),
                canJump: false,
              }
            : undefined,
          specialCaptureMovement: (movementData as any).captureMove
            ? {
                pattern: (movementData as any).captureMove,
                infiniteRays: Array(8).fill(false),
                canJump: false,
              }
            : undefined,
        });
      }

      setEffectTriggers(existingPiece.effect_triggers);
      setArtAssetId(existingPiece.art_asset_id);
      setCanPromote(existingPiece.can_promote || false);
      setPromotionOptions(existingPiece.promotion_options || []);
    }
  }, [existingPiece]);

  const toggleSquare = useCallback((row: number, col: number) => {
    setMovement(prev => ({
      ...prev,
      baseMovement: {
        ...prev.baseMovement,
        pattern: prev.baseMovement.pattern.map((patternRow, rowIndex) =>
          patternRow.map((cell, colIndex) =>
            rowIndex === row && colIndex === col ? (cell === 1 ? 0 : 1) : cell
          )
        ),
      },
    }));
  }, []);

  const toggleFirstMoveSquare = useCallback((row: number, col: number) => {
    setMovement(prev => {
      const firstMovePattern =
        prev.specialFirstMovement?.pattern ||
        Array(5)
          .fill(null)
          .map(() => Array(5).fill(0));

      const newFirstMovePattern = firstMovePattern.map((patternRow, rowIndex) =>
        patternRow.map((cell, colIndex) =>
          rowIndex === row && colIndex === col ? (cell === 1 ? 0 : 1) : cell
        )
      );

      return {
        ...prev,
        specialFirstMovement: {
          pattern: newFirstMovePattern,
          infiniteRays:
            prev.specialFirstMovement?.infiniteRays || Array(8).fill(false),
          canJump: prev.specialFirstMovement?.canJump || false,
        },
      };
    });
  }, []);

  const toggleCaptureMoveSquare = useCallback((row: number, col: number) => {
    setMovement(prev => {
      const captureMovePattern =
        prev.specialCaptureMovement?.pattern ||
        Array(5)
          .fill(null)
          .map(() => Array(5).fill(0));

      const newCaptureMovePattern = captureMovePattern.map(
        (patternRow, rowIndex) =>
          patternRow.map((cell, colIndex) =>
            rowIndex === row && colIndex === col ? (cell === 1 ? 0 : 1) : cell
          )
      );

      return {
        ...prev,
        specialCaptureMovement: {
          pattern: newCaptureMovePattern,
          infiniteRays:
            prev.specialCaptureMovement?.infiniteRays || Array(8).fill(false),
          canJump: prev.specialCaptureMovement?.canJump || false,
        },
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

  const handleDelete = async () => {
    if (!pieceId) return;

    if (
      window.confirm(
        'Are you sure you want to delete this piece? This action cannot be undone.'
      )
    ) {
      try {
        await removePiece({ id: pieceId });
        onSave(); // This will close the editor and refresh the list
      } catch (error) {
        console.error('Failed to delete piece:', error);
        alert('Failed to delete piece. Please try again.');
      }
    }
  };

  const handleDuplicate = async () => {
    if (!pieceId) return;

    try {
      await duplicatePiece({ id: pieceId });
      alert('Piece duplicated successfully!');
      onSave(); // This will close the editor and refresh the list
    } catch (error) {
      console.error('Failed to duplicate piece:', error);
      alert('Failed to duplicate piece. Please try again.');
    }
  };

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
        ...(canPromote &&
          promotionOptions.length > 0 && {
            promotion_options: promotionOptions,
          }),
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
      <h4 className="text-sm font-medium text-gray-700 mb-2">{title}</h4>
      <div className="grid grid-cols-5 gap-1 w-40 h-40 bg-gray-100 p-2 rounded-lg">
        {pattern.map((row, rowIndex) =>
          row.map((cell, colIndex) => (
            <button
              key={`${rowIndex}-${colIndex}`}
              onClick={() => onToggle(rowIndex, colIndex)}
              className={`w-7 h-7 rounded-sm border border-gray-300 transition-colors ${
                cell === 1 ? 'bg-stone-500' : 'bg-white'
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
      <p className="text-xs text-gray-500 mt-2">
        Center square (2,2) represents the piece position
      </p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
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
          </Button>
          <h2 className="text-2xl font-semibold">
            {pieceId ? 'Edit Piece' : 'Create New Piece'}
          </h2>
        </div>

        <div className="flex gap-3">
          {pieceId && (
            <>
              <Button
                variant="outline"
                onClick={handleDuplicate}
                className="text-blue-700 border-blue-200 hover:bg-blue-50"
              >
                Duplicate
              </Button>
              <Button
                variant="outline"
                onClick={handleDelete}
                className="text-red-700 border-red-200 hover:bg-red-50"
              >
                Delete
              </Button>
            </>
          )}
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isUploading}>
            {isUploading
              ? 'Uploading Image...'
              : pieceId
                ? 'Update Piece'
                : 'Create Piece'}
          </Button>
        </div>
      </div>

      {/* Basic Info */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="pieceName">Piece Name</Label>
              <Input
                id="pieceName"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Enter piece name"
                className="mt-2"
              />
            </div>

            <div className="flex items-center gap-3">
              <Checkbox
                id="isKing"
                checked={isKing}
                onCheckedChange={e => setIsKing(!!e)}
              />
              <Label htmlFor="isKing" className="text-sm font-medium">
                This is a king piece (can be captured to end the game)
              </Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Card>
        <Tabs
          value={activeTab}
          onValueChange={value =>
            setActiveTab(value as 'movement' | 'art' | 'effects' | 'promotion')
          }
        >
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="movement">Movement</TabsTrigger>
            <TabsTrigger value="art">Artwork</TabsTrigger>
            <TabsTrigger value="effects">Effects</TabsTrigger>
            <TabsTrigger value="promotion">Promotion</TabsTrigger>
          </TabsList>

          <TabsContent value="movement" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* 5x5 Pattern */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-lg font-medium text-gray-900 mb-2">
                    5x5 Movement Pattern
                  </h4>
                  <p className="text-sm text-gray-600 mb-4">
                    Define where this piece can move on a 5x5 grid. The center
                    square (middle) represents the piece's position.
                  </p>
                </div>

                {renderMovementGrid(
                  movement.baseMovement.pattern,
                  toggleSquare,
                  'Normal Movement'
                )}

                {movement.specialFirstMovement && (
                  <div className="mt-6">
                    {renderMovementGrid(
                      movement.specialFirstMovement.pattern,
                      toggleFirstMoveSquare,
                      'First Move Only'
                    )}
                  </div>
                )}

                {movement.specialCaptureMovement && (
                  <div className="mt-6">
                    {renderMovementGrid(
                      movement.specialCaptureMovement.pattern,
                      toggleCaptureMoveSquare,
                      'Capture Pattern'
                    )}
                  </div>
                )}
              </div>

              {/* Movement Options */}
              <div className="space-y-6">
                <div>
                  <h4 className="text-lg font-medium text-gray-900 mb-4">
                    Movement Options
                  </h4>

                  <div className="space-y-4">
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Infinite Rays
                        </label>
                        <p className="text-xs text-gray-500">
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
                              checked={
                                movement.baseMovement.infiniteRays[index]
                              }
                              onChange={e => {
                                const newInfiniteRays = [
                                  ...movement.baseMovement.infiniteRays,
                                ];
                                newInfiniteRays[index] = e.target.checked;
                                setMovement(prev => ({
                                  ...prev,
                                  baseMovement: {
                                    ...prev.baseMovement,
                                    infiniteRays: newInfiniteRays,
                                  },
                                }));
                              }}
                              className="w-4 h-4 text-stone-600 bg-gray-100 border-gray-300 rounded focus:ring-stone-500 focus:ring-2"
                            />
                            <label
                              htmlFor={`infinite-ray-${index}`}
                              className="text-xs text-gray-600"
                            >
                              {directionName}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Can Jump
                        </label>
                        <p className="text-xs text-gray-500">
                          Can move over other pieces without being blocked
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={movement.baseMovement.canJump}
                        onChange={e =>
                          setMovement(prev => ({
                            ...prev,
                            baseMovement: {
                              ...prev.baseMovement,
                              canJump: e.target.checked,
                            },
                          }))
                        }
                        className="w-4 h-4 text-stone-600 bg-gray-100 border-gray-300 rounded focus:ring-stone-500 focus:ring-2"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Special First Move
                        </label>
                        <p className="text-xs text-gray-500">
                          Has different movement options for the first move only
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={!!movement.specialFirstMovement}
                        onChange={e =>
                          setMovement(prev => ({
                            ...prev,
                            ...(e.target.checked
                              ? {
                                  specialFirstMovement: {
                                    pattern: Array(5)
                                      .fill(0)
                                      .map(() => Array(5).fill(0)),
                                    infiniteRays: Array(8).fill(false),
                                    canJump: false,
                                  },
                                }
                              : { specialFirstMovement: undefined }),
                          }))
                        }
                        className="w-4 h-4 text-stone-600 bg-gray-100 border-gray-300 rounded focus:ring-stone-500 focus:ring-2"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Special Capture Pattern
                        </label>
                        <p className="text-xs text-gray-500">
                          Has different movement pattern for capturing pieces
                          (separate from normal movement)
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={!!movement.specialCaptureMovement}
                        onChange={e =>
                          setMovement(prev => ({
                            ...prev,
                            ...(e.target.checked
                              ? {
                                  specialCaptureMovement: {
                                    pattern: Array(5)
                                      .fill(0)
                                      .map(() => Array(5).fill(0)),
                                    infiniteRays: Array(8).fill(false),
                                    canJump: false,
                                  },
                                }
                              : { specialCaptureMovement: undefined }),
                          }))
                        }
                        className="w-4 h-4 text-stone-600 bg-gray-100 border-gray-300 rounded focus:ring-stone-500 focus:ring-2"
                      />
                    </div>
                  </div>
                </div>

                {/* First Move Pattern Options */}
                {movement.specialFirstMovement && (
                  <div>
                    <h4 className="text-lg font-medium text-gray-900 mb-4">
                      First Move Pattern Options
                    </h4>
                    <div className="space-y-4">
                      <div className="space-y-3">
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Infinite Rays (First Move)
                          </label>
                          <p className="text-xs text-gray-500">
                            Select directions where the piece can move
                            indefinitely on its first move only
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
                                checked={
                                  movement.specialFirstMovement!.infiniteRays[
                                    index
                                  ]
                                }
                                onChange={e => {
                                  const newInfiniteRays = [
                                    ...movement.specialFirstMovement!
                                      .infiniteRays,
                                  ];
                                  newInfiniteRays[index] = e.target.checked;
                                  setMovement(prev => ({
                                    ...prev,
                                    specialFirstMovement: {
                                      ...prev.specialFirstMovement!,
                                      infiniteRays: newInfiniteRays,
                                    },
                                  }));
                                }}
                                className="w-4 h-4 text-stone-600 bg-gray-100 border-gray-300 rounded focus:ring-stone-500 focus:ring-2"
                              />
                              <span className="text-sm text-gray-700">
                                {directionName}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Can Jump (First Move)
                          </label>
                          <p className="text-xs text-gray-500">
                            Can move over other pieces on first move only
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={movement.specialFirstMovement!.canJump}
                          onChange={e =>
                            setMovement(prev => ({
                              ...prev,
                              specialFirstMovement: {
                                ...prev.specialFirstMovement!,
                                canJump: e.target.checked,
                              },
                            }))
                          }
                          className="w-4 h-4 text-stone-600 bg-gray-100 border-gray-300 rounded focus:ring-stone-500 focus:ring-2"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Capture Move Pattern Options */}
                {movement.specialCaptureMovement && (
                  <div>
                    <h4 className="text-lg font-medium text-gray-900 mb-4">
                      Capture Move Pattern Options
                    </h4>
                    <div className="space-y-4">
                      <div className="space-y-3">
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Infinite Rays (Capture)
                          </label>
                          <p className="text-xs text-gray-500">
                            Select directions where the piece can move
                            indefinitely when capturing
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
                                checked={
                                  movement.specialCaptureMovement!.infiniteRays[
                                    index
                                  ]
                                }
                                onChange={e => {
                                  const newInfiniteRays = [
                                    ...movement.specialCaptureMovement!
                                      .infiniteRays,
                                  ];
                                  newInfiniteRays[index] = e.target.checked;
                                  setMovement(prev => ({
                                    ...prev,
                                    specialCaptureMovement: {
                                      ...prev.specialCaptureMovement!,
                                      infiniteRays: newInfiniteRays,
                                    },
                                  }));
                                }}
                                className="w-4 h-4 text-stone-600 bg-gray-100 border-gray-300 rounded focus:ring-stone-500 focus:ring-2"
                              />
                              <span className="text-sm text-gray-700">
                                {directionName}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Can Jump (Capture)
                          </label>
                          <p className="text-xs text-gray-500">
                            Can move over other pieces when capturing
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={movement.specialCaptureMovement!.canJump}
                          onChange={e =>
                            setMovement(prev => ({
                              ...prev,
                              specialCaptureMovement: {
                                ...prev.specialCaptureMovement!,
                                canJump: e.target.checked,
                              },
                            }))
                          }
                          className="w-4 h-4 text-stone-600 bg-gray-100 border-gray-300 rounded focus:ring-stone-500 focus:ring-2"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Preview */}
                <div>
                  <h4 className="text-lg font-medium text-gray-900 mb-3">
                    Preview
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>
                        <strong>Pattern:</strong>{' '}
                        {movement.baseMovement.pattern.some((row: number[]) =>
                          row.some((cell: number) => cell === 1)
                        )
                          ? 'Defined'
                          : 'None'}
                      </p>
                      <p>
                        <strong>Infinite Rays:</strong>{' '}
                        {movement.baseMovement.infiniteRays.some(ray => ray)
                          ? movement.baseMovement.infiniteRays
                              .map((ray, index) =>
                                ray ? DIRECTION_NAMES[index] : null
                              )
                              .filter(Boolean)
                              .join(', ')
                          : 'None'}
                      </p>
                      <p>
                        <strong>Can Jump:</strong>{' '}
                        {movement.baseMovement.canJump ? 'Yes' : 'No'}
                      </p>
                      <p>
                        <strong>First Move:</strong>{' '}
                        {movement.specialFirstMovement ? 'Special' : 'Normal'}
                        {movement.specialFirstMovement && (
                          <span className="ml-2 text-xs">
                            (Jump:{' '}
                            {movement.specialFirstMovement.canJump
                              ? 'Yes'
                              : 'No'}
                            , Rays:{' '}
                            {movement.specialFirstMovement.infiniteRays.some(
                              ray => ray
                            )
                              ? movement.specialFirstMovement.infiniteRays
                                  .map((ray, index) =>
                                    ray ? DIRECTION_NAMES[index] : null
                                  )
                                  .filter(Boolean)
                                  .join(', ')
                              : 'None'}
                            )
                          </span>
                        )}
                      </p>
                      <p>
                        <strong>Capture Pattern:</strong>{' '}
                        {movement.specialCaptureMovement
                          ? 'Special'
                          : 'Same as Movement'}
                        {movement.specialCaptureMovement && (
                          <span className="ml-2 text-xs">
                            (Jump:{' '}
                            {movement.specialCaptureMovement.canJump
                              ? 'Yes'
                              : 'No'}
                            , Rays:{' '}
                            {movement.specialCaptureMovement.infiniteRays.some(
                              ray => ray
                            )
                              ? movement.specialCaptureMovement.infiniteRays
                                  .map((ray, index) =>
                                    ray ? DIRECTION_NAMES[index] : null
                                  )
                                  .filter(Boolean)
                                  .join(', ')
                              : 'None'}
                            )
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="art" className="space-y-6">
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-2">
                Piece Artwork
              </h4>
              <p className="text-sm text-gray-600 mb-4">
                Upload custom artwork for your piece. Supports PNG and SVG
                formats with automatic thumbnail generation.
              </p>
            </div>

            {/* Current Asset Display */}
            {existingAsset && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-white rounded-lg flex items-center justify-center">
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
                    <h5 className="font-medium text-green-900">
                      Current Artwork
                    </h5>
                    <p className="text-sm text-green-700">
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
              <h5 className="font-medium text-gray-900">
                {existingAsset ? 'Upload New Artwork' : 'Upload Artwork'}
              </h5>

              {isUploading && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    <p className="text-sm text-blue-700">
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
                className="border-2 border-dashed border-gray-300 rounded-lg"
              />

              {uploadError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-sm text-red-700">{uploadError}</p>
                </div>
              )}

              {selectedAsset && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h6 className="font-medium text-blue-900 mb-2">
                    Upload Preview
                  </h6>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedAsset.thumbnails.map((thumb, index) => (
                      <div key={index} className="space-y-2">
                        <div className="w-full h-20 bg-white rounded border flex items-center justify-center">
                          <img
                            src={thumb.dataUrl}
                            alt={`Thumbnail ${thumb.size.width}x${thumb.size.height}`}
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                        <p className="text-xs text-center text-blue-700">
                          {thumb.size.width}×{thumb.size.height}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="effects" className="space-y-6">
            <EffectsTab
              selectedEffects={effectTriggers}
              onEffectsChange={setEffectTriggers}
            />
          </TabsContent>

          <TabsContent value="promotion" className="space-y-6">
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-medium text-gray-900 mb-2">
                  Piece Promotion Settings
                </h4>
                <p className="text-sm text-gray-600 mb-6">
                  Configure whether this piece can promote when it reaches the
                  opposite side of the board, and which pieces it can promote
                  to.
                </p>
              </div>

              <div className="space-y-6">
                {/* Can Promote Toggle */}
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Can Promote
                    </label>
                    <p className="text-xs text-gray-500 mt-1">
                      Allow this piece to promote when reaching the opposite
                      side of the board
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
                    className="w-4 h-4 text-stone-600 bg-gray-100 border-gray-300 rounded focus:ring-stone-500 focus:ring-2"
                  />
                </div>

                {/* Promotion Options */}
                {canPromote && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Promotion Options
                        </label>
                        <p className="text-xs text-gray-500 mt-1">
                          Choose which pieces this piece can promote to
                        </p>
                      </div>
                      <button
                        onClick={() => setShowPromotionDrawer(true)}
                        className="px-4 py-2 bg-stone-600 text-white rounded-lg transition-colors font-medium text-sm"
                      >
                        {promotionOptions.length > 0
                          ? `Edit Options (${promotionOptions.length})`
                          : 'Select Pieces'}
                      </button>
                    </div>

                    {/* Selected Options Preview */}
                    {promotionOptions.length > 0 && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <h5 className="font-medium text-green-900 mb-2">
                          Selected Promotion Pieces ({promotionOptions.length})
                        </h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {promotionOptions.map(pieceId => {
                            // We'll need to get the piece name from the pieces list
                            // For now, just show the ID
                            return (
                              <div
                                key={pieceId}
                                className="flex items-center gap-2 bg-white rounded px-3 py-2 text-sm"
                              >
                                <span className="text-gray-600">
                                  {pieceId.slice(-8)}
                                </span>
                                <button
                                  onClick={() => {
                                    setPromotionOptions(prev =>
                                      prev.filter(id => id !== pieceId)
                                    );
                                  }}
                                  className="text-red-500"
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
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <p className="text-sm text-yellow-700">
                          No promotion pieces selected. Click "Select Pieces" to
                          choose which pieces this piece can promote to when
                          reaching the opposite side.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </Card>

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
