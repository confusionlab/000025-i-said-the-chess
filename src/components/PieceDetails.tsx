'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback, useEffect } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { ProcessedAsset } from '@/lib/assetManager';

import AssetUploader from './AssetUploader';
import EffectsTab from './EffectsTab';
import MovementPattern from './MovementPattern';
import PieceImage from './PieceImage';
import { NavHeader } from './NavHeader';
import { Button } from './ui/button';
import PiecePropertySection from './PiecePropertySection';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';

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

interface PieceDetailsProps {
  pieceId: Id<'piece_types'>;
  onClose: () => void;
  onEdit: (pieceId: Id<'piece_types'>) => void;
}

const PieceDetails: React.FC<PieceDetailsProps> = ({
  pieceId,
  onClose,
  onEdit,
}) => {
  // Edit mode state
  const [isEditMode, setIsEditMode] = useState(false);

  // Builder state (only used in edit mode)
  const [name, setName] = useState('');
  const [isKing, setIsKing] = useState(false);
  const [movement, setMovement] = useState<PieceMovement>({
    baseMovement: {
      pattern: Array(5)
        .fill(null)
        .map(() => Array(5).fill(0)),
      infiniteRays: Array(8).fill(false),
      canJump: false,
    },
  });
  const [effectTriggers, setEffectTriggers] = useState<string[]>([]);
  const [artAssetId, setArtAssetId] = useState<Id<'assets'> | undefined>();
  const [canPromote, setCanPromote] = useState(false);
  const [promotionOptions, setPromotionOptions] = useState<Id<'piece_types'>[]>(
    []
  );

  // Queries and mutations
  const piece = useQuery(api.pieces.get, { id: pieceId });
  const existingAsset = useQuery(
    api.assets.get,
    artAssetId ? { id: artAssetId } : 'skip'
  );
  const updatePiece = useMutation(api.pieces.update);
  const generateUploadUrl = useMutation(api.assets.generateUploadUrl);
  const saveStorageId = useMutation(api.assets.saveStorageId);

  // Load existing piece data when entering edit mode
  useEffect(() => {
    if (isEditMode && piece) {
      setName(piece.name);
      setIsKing(piece.is_king);

      const movementData = piece.movement;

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

      setEffectTriggers(piece.effect_triggers);
      setArtAssetId(piece.art_asset_id);
      setCanPromote(piece.can_promote || false);
      setPromotionOptions(piece.promotion_options || []);
    }
  }, [isEditMode, piece]);

  // Save handler
  const handleSave = useCallback(async () => {
    if (!piece) return;

    try {
      await updatePiece({
        id: pieceId,
        name,
        is_king: isKing,
        movement,
        effect_triggers: effectTriggers,
        art_asset_id: artAssetId,
        can_promote: canPromote,
        promotion_options: promotionOptions,
      });

      setIsEditMode(false);
      // Don't call onEdit - just stay in the merged component
    } catch (error) {
      console.error('Failed to save piece:', error);
      alert('Failed to save piece. Please try again.');
    }
  }, [
    piece,
    pieceId,
    name,
    isKing,
    movement,
    effectTriggers,
    artAssetId,
    canPromote,
    promotionOptions,
    updatePiece,
  ]);

  // Asset upload handler
  const handleAssetUpload = useCallback(
    async (asset: ProcessedAsset) => {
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
          originalName: asset.metadata.originalName,
        });

        setArtAssetId(assetId);
      } catch (error) {
        console.error('Failed to upload asset:', error);
        alert('Failed to upload asset. Please try again.');
      }
    },
    [generateUploadUrl, saveStorageId]
  );

  if (!piece) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-stone-600"></div>
      </div>
    );
  }

  const renderMovementPattern = (pattern: number[][], title: string) => {
    return (
      <div className="flex flex-col items-center gap-2">
        <h3 className="text-sm font-medium text-gray-700">{title}</h3>
        <div className="grid grid-cols-5 gap-1 w-24 h-24 bg-gray-100 p-2 rounded-lg">
          {pattern.map((row, rowIndex) =>
            row.map((cell, colIndex) => (
              <div
                key={`${rowIndex}-${colIndex}`}
                className={`w-4 h-4 rounded-sm border border-gray-300 ${
                  cell === 1 ? 'bg-stone-500' : 'bg-white'
                }`}
                title={cell === 1 ? 'Can move here' : 'Cannot move here'}
              />
            ))
          )}
        </div>
      </div>
    );
  };

  const renderMovementPatterns = () => {
    const movementData = piece.movement;
    const pattern =
      movementData.baseMovement?.pattern ||
      (movementData as any).pattern ||
      Array(5)
        .fill(null)
        .map(() => Array(5).fill(0));
    const firstMove =
      movementData.specialFirstMovement?.pattern ||
      (movementData as any).firstMove;
    const captureMove =
      movementData.specialCaptureMovement?.pattern ||
      (movementData as any).captureMove;

    // Create an all-off pattern (5x5 grid of zeros) for undefined patterns
    const allOffPattern = Array(5)
      .fill(null)
      .map(() => Array(5).fill(0));

    return (
      <div className="flex justify-center gap-8">
        {/* Main Movement Pattern */}
        {renderMovementPattern(pattern || allOffPattern, 'Main Movement')}

        {/* Special First Move Pattern */}
        {renderMovementPattern(
          firstMove || allOffPattern,
          'Special First Move'
        )}

        {/* Special Capture Move Pattern */}
        {renderMovementPattern(
          captureMove || allOffPattern,
          'Special Capture Move'
        )}
      </div>
    );
  };

  return (
    <div className="">
      <NavHeader
        leftButton={
          <button
            onClick={onClose}
            className="p-2 rounded-lg transition-colors"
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
        }
        rightButton={
          isEditMode ? (
            <div className="flex gap-2">
              <Button onClick={() => setIsEditMode(false)} variant="outline">
                Cancel
              </Button>
              <Button onClick={handleSave}>Save Changes</Button>
            </div>
          ) : (
            <Button onClick={() => setIsEditMode(true)} variant="link">
              Edit Piece
            </Button>
          )
        }
      />

      {/* Title and Images */}
      <div className="flex flex-col items-center justify-center gap-8 pt-16">
        {isEditMode ? (
          <div className="flex flex-col items-center gap-4">
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Piece Name"
              className="text-4xl font-bold text-center border-none bg-transparent"
            />
            <div className="flex items-center gap-2">
              <Checkbox
                id="is-king"
                checked={isKing}
                onCheckedChange={checked => setIsKing(checked === true)}
              />
              <Label htmlFor="is-king">Is King</Label>
            </div>
          </div>
        ) : (
          <h1 className="text-7xl font-bold">{piece.name}</h1>
        )}

        <div className="flex items-center justify-center gap-8">
          <PieceImage pieceTypeId={pieceId} color="white" />
          <PieceImage pieceTypeId={pieceId} color="black" />
        </div>
      </div>

      {/* Movement Section */}
      <PiecePropertySection
        sectionTitle="Movement"
        sectionCheckboxes={[
          <div key="can-jump" className="flex items-start gap-3">
            <Checkbox
              checked={
                isEditMode
                  ? movement.baseMovement.canJump
                  : (piece.movement as any).canJump ||
                    piece.movement.baseMovement?.canJump
              }
              disabled={!isEditMode}
            />
            <Label>Can Jump</Label>
          </div>,
          <div key="can-go-infinite" className="flex items-start gap-3">
            <Checkbox
              checked={
                isEditMode
                  ? movement.baseMovement.infiniteRays.some(ray => ray)
                  : (piece.movement as any).infiniteRays?.some(
                      (ray: boolean) => ray
                    ) ||
                    piece.movement.baseMovement?.infiniteRays?.some(
                      (ray: boolean) => ray
                    )
              }
              disabled={!isEditMode}
            />
            <Label>Can Go Infinite</Label>
          </div>,
        ]}
        sectionContent={
          <div className="grid grid-cols-3 gap-6">
            {/* Normal Movement - Always visible */}
            <div>
              <MovementPattern
                data={movement.baseMovement}
                onChange={
                  isEditMode
                    ? data =>
                        setMovement(prev => ({
                          ...prev,
                          baseMovement: data,
                        }))
                    : () => {}
                }
                title="Normal Movement"
                disabled={!isEditMode}
              />
            </div>

            {/* First Move - Always visible, conditionally enabled */}
            <div className={!movement.specialFirstMovement ? 'opacity-50' : ''}>
              {isEditMode && (
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <Label className="text-sm font-medium text-gray-700">
                      Special First Move
                    </Label>
                    <p className="text-xs text-gray-500">
                      Different movement for first move only
                    </p>
                  </div>
                  <Checkbox
                    checked={!!movement.specialFirstMovement}
                    onCheckedChange={checked =>
                      setMovement(prev => ({
                        ...prev,
                        ...(checked
                          ? {
                              specialFirstMovement: {
                                pattern: Array(7)
                                  .fill(null)
                                  .map(() => Array(7).fill(0)),
                                infiniteRays: Array(8).fill(false),
                                canJump: false,
                              },
                            }
                          : { specialFirstMovement: undefined }),
                      }))
                    }
                  />
                </div>
              )}
              <MovementPattern
                data={
                  movement.specialFirstMovement || {
                    pattern: Array(7)
                      .fill(null)
                      .map(() => Array(7).fill(0)),
                    infiniteRays: Array(8).fill(false),
                    canJump: false,
                  }
                }
                onChange={
                  isEditMode
                    ? data =>
                        setMovement(prev => ({
                          ...prev,
                          specialFirstMovement: data,
                        }))
                    : () => {}
                }
                title="First Move Only"
                disabled={!isEditMode || !movement.specialFirstMovement}
              />
            </div>

            {/* Capture Move - Always visible, conditionally enabled */}
            <div
              className={!movement.specialCaptureMovement ? 'opacity-50' : ''}
            >
              {isEditMode && (
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <Label className="text-sm font-medium text-gray-700">
                      Special Capture Pattern
                    </Label>
                    <p className="text-xs text-gray-500">
                      Different movement for capturing pieces
                    </p>
                  </div>
                  <Checkbox
                    checked={!!movement.specialCaptureMovement}
                    onCheckedChange={checked =>
                      setMovement(prev => ({
                        ...prev,
                        ...(checked
                          ? {
                              specialCaptureMovement: {
                                pattern: Array(7)
                                  .fill(null)
                                  .map(() => Array(7).fill(0)),
                                infiniteRays: Array(8).fill(false),
                                canJump: false,
                              },
                            }
                          : { specialCaptureMovement: undefined }),
                      }))
                    }
                  />
                </div>
              )}
              <MovementPattern
                data={
                  movement.specialCaptureMovement || {
                    pattern: Array(7)
                      .fill(null)
                      .map(() => Array(7).fill(0)),
                    infiniteRays: Array(8).fill(false),
                    canJump: false,
                  }
                }
                onChange={
                  isEditMode
                    ? data =>
                        setMovement(prev => ({
                          ...prev,
                          specialCaptureMovement: data,
                        }))
                    : () => {}
                }
                title="Capture Pattern"
                disabled={!isEditMode || !movement.specialCaptureMovement}
              />
            </div>
          </div>
        }
      />

      {/* Art Section */}
      <PiecePropertySection
        sectionTitle="Art"
        sectionCheckboxes={[]}
        sectionContent={
          isEditMode ? (
            <div className="space-y-4">
              <AssetUploader onUpload={handleAssetUpload} />
              {existingAsset && (
                <div className="text-sm text-gray-600">
                  Current asset: {existingAsset.original_name}
                </div>
              )}
            </div>
          ) : (
            <div className="text-sm text-gray-600">
              {piece.art_asset_id ? 'Custom art uploaded' : 'Using default art'}
            </div>
          )
        }
      />

      {/* Effects Section */}
      <PiecePropertySection
        sectionTitle="Effects"
        sectionCheckboxes={[]}
        sectionContent={
          isEditMode ? (
            <EffectsTab
              selectedEffects={effectTriggers}
              onEffectsChange={setEffectTriggers}
            />
          ) : (
            <div className="text-sm text-gray-600">
              {piece.effect_triggers.length > 0
                ? `Active effects: ${piece.effect_triggers.join(', ')}`
                : 'No effects configured'}
            </div>
          )
        }
      />
    </div>
  );
};

export default PieceDetails;
