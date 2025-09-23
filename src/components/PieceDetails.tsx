'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback, useEffect, useMemo } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import AssetDrawer from './AssetDrawer';
import EffectsSection from './EffectsSection';
import MovementPattern from './MovementPattern';
import PieceImage from './PieceImage';
import PiecesLibraryDrawer from './PiecesLibraryDrawer';
import CaptureRestrictionsSection from './CaptureRestrictionsSection';
import { NavHeader } from './NavHeader';
import { Button } from './ui/button';
import PiecePropertySection from './PiecePropertySection';
import { Checkbox } from './ui/checkbox';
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
  pieceId: Id<'piece_types'> | null;
  onClose: () => void;
  onCreated?: (id: Id<'piece_types'>) => void;
}

const PieceDetails: React.FC<PieceDetailsProps> = ({
  pieceId,
  onClose,
  onCreated,
}) => {
  // Edit mode state - automatically enter edit mode for creation
  const [isEditMode, setIsEditMode] = useState(!pieceId);
  const [showAssetDrawer, setShowAssetDrawer] = useState(false);
  const [showPromotionDrawer, setShowPromotionDrawer] = useState(false);

  // Builder state (only used in edit mode)
  const [name, setName] = useState('');
  const [isKing, setIsKing] = useState(false);
  const [isObjectPiece, setIsObjectPiece] = useState(false);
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
  const [canPromote, setCanPromote] = useState(false);
  const [promotionOptions, setPromotionOptions] = useState<Id<'piece_types'>[]>(
    []
  );
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [tempAssetId, setTempAssetId] = useState<Id<'assets'> | null>(null);
  const [captureBlock, setCaptureBlock] = useState<any>(undefined);

  // Queries and mutations
  const piece = useQuery(api.pieces.get, pieceId ? { id: pieceId } : 'skip');
  const allPieces = useQuery(api.pieces.list);
  const allTags = useQuery(api.pieces.getAllTags, {});
  const updatePiece = useMutation(api.pieces.update);
  const createPiece = useMutation(api.pieces.create);
  const duplicatePiece = useMutation(api.pieces.duplicate);
  const deletePiece = useMutation(api.pieces.remove);

  // Filter available tags based on current input and existing tags
  const availableTags =
    allTags?.filter(tag => {
      const matchesInput =
        newTag.length === 0 || tag.toLowerCase().includes(newTag.toLowerCase());
      const notAlreadyAdded = !tags.includes(tag);
      return matchesInput && notAlreadyAdded;
    }) || [];

  // Helper function to convert effect names to effect objects
  const convertEffectNamesToObjects = useCallback((_effectNames: string[]) => {
    // Effects functionality has been removed - return empty array
    return [];
  }, []);

  // Helper function to get promotion piece by ID
  const getPromotionPiece = useCallback(
    (pieceId: Id<'piece_types'>) => {
      return allPieces?.find(p => p._id === pieceId);
    },
    [allPieces]
  );

  // Normalized movement for view mode (reads directly from piece)
  const viewMovement = React.useMemo<PieceMovement>(() => {
    const defaultPattern = Array(5)
      .fill(null)
      .map(() => Array(5).fill(0));
    const toEightBools = (value: boolean | boolean[] | undefined): boolean[] =>
      Array.isArray(value) ? value : Array(8).fill(!!value);

    if (!piece || !piece.movement) {
      return {
        baseMovement: {
          pattern: defaultPattern,
          infiniteRays: Array(8).fill(false),
          canJump: false,
        },
      };
    }

    const m: any = piece.movement;
    const baseSrc: any = m.baseMovement
      ? m.baseMovement
      : m.pattern
        ? {
            pattern: m.pattern,
            infiniteRays: m.infiniteRays,
            canJump: m.canJump,
          }
        : undefined;
    const firstSrc: any = m.specialFirstMovement
      ? m.specialFirstMovement
      : m.firstMove
        ? { pattern: m.firstMove, infiniteRays: false, canJump: false }
        : undefined;
    const captureSrc: any = m.specialCaptureMovement
      ? m.specialCaptureMovement
      : m.captureMove
        ? { pattern: m.captureMove, infiniteRays: false, canJump: false }
        : undefined;

    const movementNormalized: PieceMovement = {
      baseMovement: baseSrc?.pattern
        ? {
            pattern: baseSrc.pattern,
            infiniteRays: toEightBools(baseSrc.infiniteRays),
            canJump: !!baseSrc.canJump,
          }
        : {
            pattern: defaultPattern,
            infiniteRays: Array(8).fill(false),
            canJump: false,
          },
      specialFirstMovement: firstSrc?.pattern
        ? {
            pattern: firstSrc.pattern,
            infiniteRays: toEightBools(firstSrc.infiniteRays),
            canJump: !!firstSrc.canJump,
          }
        : undefined,
      specialCaptureMovement: captureSrc?.pattern
        ? {
            pattern: captureSrc.pattern,
            infiniteRays: toEightBools(captureSrc.infiniteRays),
            canJump: !!captureSrc.canJump,
          }
        : undefined,
    };

    return movementNormalized;
  }, [piece]);

  // Initialize form state from piece data or defaults
  const formState = useMemo(() => {
    if (piece) {
      // Load from existing piece
      const movementData = piece.movement;
      let normalizedMovement;

      if (movementData.baseMovement) {
        // New schema format
        normalizedMovement = {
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
        };
      } else {
        // Old schema format - migrate to new format
        const infiniteRaysArray = Array.isArray(
          (movementData as any).infiniteRays
        )
          ? (movementData as any).infiniteRays
          : Array(8).fill((movementData as any).infiniteRays);

        normalizedMovement = {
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
        };
      }

      return {
        name: piece.name,
        isKing: piece.is_king,
        isObjectPiece: piece.is_object_piece,
        movement: normalizedMovement,
        effectTriggers: piece.effects?.map(e => e.name) || [],
        canPromote: piece.can_promote || false,
        promotionOptions: piece.promotion_options || [],
        tags: piece.tags || [],
        captureBlock: piece.metadata?.captureBlock || undefined,
      };
    } else {
      // Default values for new piece
      return {
        name: '',
        isKing: false,
        isObjectPiece: false,
        movement: {
          baseMovement: {
            pattern: Array(5)
              .fill(null)
              .map(() => Array(5).fill(0)),
            infiniteRays: Array(8).fill(false),
            canJump: false,
          },
        },
        effectTriggers: [],
        canPromote: false,
        promotionOptions: [],
        tags: [],
        captureBlock: undefined,
      };
    }
  }, [piece]);

  // Initialize state from computed form state
  useEffect(() => {
    setName(formState.name);
    setIsKing(formState.isKing);
    setIsObjectPiece(formState.isObjectPiece);
    setMovement(formState.movement);
    setEffectTriggers(formState.effectTriggers);
    setCanPromote(formState.canPromote);
    setPromotionOptions(formState.promotionOptions);
    setTags(formState.tags);
    setCaptureBlock(formState.captureBlock);
  }, [formState]);

  // Save handler
  const handleSave = useCallback(async () => {
    try {
      const metadataToSave = {
        ...(captureBlock && { captureBlock }),
      };

      console.log('🔍 [PIECE DETAILS] Saving piece with metadata:', {
        captureBlock,
        metadataToSave,
      });

      if (pieceId) {
        // Editing existing piece
        await updatePiece({
          id: pieceId,
          name,
          is_king: isKing,
          is_object_piece: isObjectPiece,
          movement,
          effects: convertEffectNamesToObjects(effectTriggers),
          can_promote: canPromote,
          promotion_options: promotionOptions,
          ...(tags.length > 0 && { tags: tags }),
          ...(tempAssetId ? { art_asset_id: tempAssetId } : {}),
          metadata: metadataToSave,
        });
      } else {
        // Creating new piece
        const newId = await createPiece({
          name,
          is_king: isKing,
          is_object_piece: isObjectPiece,
          movement,
          effects: convertEffectNamesToObjects(effectTriggers),
          can_promote: canPromote,
          promotion_options: promotionOptions,
          ...(tags.length > 0 && { tags: tags }),
          ...(tempAssetId ? { art_asset_id: tempAssetId } : {}),
          metadata: metadataToSave,
        });

        // If parent wants to continue editing/viewing the created piece, notify with ID
        if (onCreated && newId) {
          onCreated(newId as Id<'piece_types'>);
          // Switch to view mode for newly created piece
          setIsEditMode(false);
          return;
        }
      }

      setIsEditMode(false);

      // For new piece creation, return to library
      if (!pieceId) {
        onClose();
      }
    } catch (error) {
      console.error('Failed to save piece:', error);
      alert('Failed to save piece. Please try again.');
    }
  }, [
    pieceId,
    name,
    isKing,
    isObjectPiece,
    movement,
    effectTriggers,
    canPromote,
    promotionOptions,
    tags,
    updatePiece,
    createPiece,
    convertEffectNamesToObjects,
    onCreated,
    tempAssetId,
  ]);

  // Handle duplicate
  const handleDuplicate = useCallback(async () => {
    if (!pieceId) return;

    try {
      await duplicatePiece({ id: pieceId });
      alert('Piece duplicated successfully!');
      onClose(); // Close the details view to show the updated library
    } catch (error) {
      console.error('Error duplicating piece:', error);
      alert('Failed to duplicate piece. Please try again.');
    }
  }, [pieceId, duplicatePiece, onClose]);

  // Handle delete
  const handleDelete = useCallback(async () => {
    if (!pieceId) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${piece?.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await deletePiece({ id: pieceId });
      alert('Piece deleted successfully!');
      onClose(); // Close the details view
    } catch (error) {
      console.error('Error deleting piece:', error);
      alert('Failed to delete piece. Please try again.');
    }
  }, [pieceId, piece?.name, deletePiece, onClose]);

  if (pieceId && !piece) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-stone-600"></div>
      </div>
    );
  }

  return (
    <div className="">
      <NavHeader
        leftButton={
          isEditMode ? (
            <Button
              onClick={() => (pieceId ? setIsEditMode(false) : onClose())}
              variant="link"
            >
              Cancel
            </Button>
          ) : (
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
          )
        }
        rightButton={
          isEditMode ? (
            <Button onClick={handleSave} variant="link">
              Save Changes
            </Button>
          ) : (
            <div className="flex items-center gap-3">
              {pieceId && (
                <>
                  <Button
                    onClick={handleDuplicate}
                    variant="link"
                    className="text-blue-600 hover:text-blue-700"
                    title="Duplicate piece"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                  </Button>
                  <Button
                    onClick={handleDelete}
                    variant="link"
                    className="text-red-600 hover:text-red-700"
                    title="Delete piece"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </Button>
                </>
              )}
              <Button onClick={() => setIsEditMode(true)} variant="link">
                Edit Piece
              </Button>
            </div>
          )
        }
      />

      {/* Title and Images */}
      <div className="flex flex-col items-center justify-center gap-8 pt-16">
        {isEditMode ? (
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Piece Name"
            className="text-7xl font-bold text-center border-2 border-dashed border-gray-300 bg-transparent hover:border-gray-400 focus:border-blue-500 focus:outline-none px-4 py-2 rounded-lg w-full max-w-md"
            autoFocus
          />
        ) : (
          <h1 className="text-7xl font-bold">{piece?.name || 'New Piece'}</h1>
        )}

        {isEditMode ? (
          <div className="relative group">
            <button
              type="button"
              className="w-full cursor-pointer border-none bg-transparent p-0"
              onClick={() => {
                console.log('Piece visual clicked!');
                setShowAssetDrawer(true);
              }}
            >
              <div className="w-96 flex items-center justify-center gap-8">
                <div className="flex-1">
                  <PieceImage
                    pieceTypeId={pieceId}
                    color="white"
                    tempAssetId={tempAssetId}
                  />
                </div>
                <div className="flex-1">
                  <PieceImage
                    pieceTypeId={pieceId}
                    color="black"
                    tempAssetId={tempAssetId}
                  />
                </div>
              </div>
            </button>

            {/* Pencil Edit Icon */}
            <div className="absolute top-2 right-2 z-10">
              <div className="bg-blue-500 text-white rounded-full p-1.5 shadow-lg">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-96 flex items-center justify-center gap-8">
            <div className="flex-1">
              <PieceImage
                pieceTypeId={pieceId}
                color="white"
                tempAssetId={tempAssetId}
              />
            </div>
            <div className="flex-1">
              <PieceImage
                pieceTypeId={pieceId}
                color="black"
                tempAssetId={tempAssetId}
              />
            </div>
          </div>
        )}
      </div>

      {/* Settings Section */}
      <PiecePropertySection
        sectionTitle="Settings"
        sectionCheckboxes={[
          <div key="is-king" className="flex items-center gap-2">
            <Checkbox
              id="is-king"
              checked={isEditMode ? isKing : (piece?.is_king ?? false)}
              onCheckedChange={checked => setIsKing(checked === true)}
              disabled={!isEditMode}
            />
            <Label htmlFor="is-king">Is King</Label>
          </div>,
          <div key="is-object-piece" className="flex items-center gap-2">
            <Checkbox
              id="is-object-piece"
              checked={
                isEditMode ? isObjectPiece : (piece?.is_object_piece ?? false)
              }
              onCheckedChange={checked => setIsObjectPiece(checked === true)}
              disabled={!isEditMode}
            />
            <Label htmlFor="is-object-piece">Is Object Piece</Label>
          </div>,
        ]}
        sectionContent={
          isEditMode ? (
            <div className="space-y-4">
              <div>
                <h4 className="text-lg font-medium text-gray-900 mb-2">
                  Piece Tags
                </h4>
                <p className="text-sm text-gray-600 mb-4">
                  Add tags to categorize and filter this piece in the library.
                </p>
              </div>

              {/* Tag Input */}
              <div className="space-y-4">
                <div className="relative">
                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        value={newTag}
                        onChange={e => {
                          setNewTag(e.target.value);
                          setShowTagSuggestions(true);
                        }}
                        onFocus={() => setShowTagSuggestions(true)}
                        onBlur={() => {
                          // Delay hiding suggestions to allow clicking on them
                          setTimeout(() => setShowTagSuggestions(false), 150);
                        }}
                        placeholder="Enter a tag name"
                        onKeyPress={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (
                              newTag.trim() &&
                              !tags.includes(newTag.trim())
                            ) {
                              setTags([...tags, newTag.trim()]);
                              setNewTag('');
                              setShowTagSuggestions(false);
                            }
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-stone-500 focus:border-transparent"
                      />

                      {/* Tag Suggestions Dropdown */}
                      {showTagSuggestions && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-40 overflow-y-auto">
                          <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-200">
                            {newTag.length === 0
                              ? `All available tags (${availableTags.length})`
                              : `${availableTags.length} suggestion${availableTags.length !== 1 ? 's' : ''} available`}
                          </div>
                          {availableTags.length > 0 ? (
                            availableTags.slice(0, 10).map(tag => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => {
                                  setTags([...tags, tag]);
                                  setNewTag('');
                                  setShowTagSuggestions(false);
                                }}
                                className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
                              >
                                {tag}
                              </button>
                            ))
                          ) : (
                            <div className="px-3 py-2 text-sm text-gray-500">
                              No matching tags found. Type to create a new tag.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <Button
                      onClick={() => {
                        if (newTag.trim() && !tags.includes(newTag.trim())) {
                          setTags([...tags, newTag.trim()]);
                          setNewTag('');
                          setShowTagSuggestions(false);
                        }
                      }}
                      disabled={!newTag.trim() || tags.includes(newTag.trim())}
                      variant="outline"
                      size="sm"
                    >
                      Add Tag
                    </Button>
                  </div>
                </div>

                {/* Current Tags */}
                {tags.length > 0 && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      Current Tags ({tags.length})
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-1 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm"
                        >
                          <span>{tag}</span>
                          <button
                            onClick={() => {
                              setTags(tags.filter((_, i) => i !== index));
                            }}
                            className="ml-1 text-blue-600 hover:text-blue-800"
                            type="button"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {tags.length === 0 && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <p className="text-sm text-gray-500 text-center">
                      No tags added yet. Add tags to help organize and filter
                      this piece.
                    </p>
                    {allTags && allTags.length > 0 && (
                      <p className="text-xs text-gray-400 text-center mt-2">
                        Available tags from other pieces will appear as
                        suggestions when you start typing.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {piece?.tags && piece.tags.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {piece!.tags!.map((tag, index) => (
                    <span
                      key={index}
                      className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No tags assigned</p>
              )}
            </div>
          )
        }
      />

      {/* Movement Section */}
      <PiecePropertySection
        sectionTitle="Movement"
        sectionCheckboxes={[]}
        sectionContent={
          <div className="grid grid-cols-3 gap-6">
            {/* Normal Movement - Always visible */}
            <div>
              <MovementPattern
                data={
                  isEditMode ? movement.baseMovement : viewMovement.baseMovement
                }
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
            <div
              className={
                !(isEditMode
                  ? movement.specialFirstMovement
                  : viewMovement.specialFirstMovement)
                  ? 'opacity-50'
                  : ''
              }
            >
              {isEditMode && (
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Checkbox
                    checked={!!movement.specialFirstMovement}
                    onCheckedChange={checked =>
                      setMovement(prev => ({
                        ...prev,
                        ...(checked
                          ? {
                              specialFirstMovement: {
                                pattern: Array(5)
                                  .fill(null)
                                  .map(() => Array(5).fill(0)),
                                infiniteRays: Array(8).fill(false),
                                canJump: false,
                              },
                            }
                          : { specialFirstMovement: undefined }),
                      }))
                    }
                  />
                  <Label className="text-sm font-medium text-gray-700">
                    Special First Movement
                  </Label>
                </div>
              )}
              <MovementPattern
                data={
                  isEditMode
                    ? movement.specialFirstMovement || {
                        pattern: Array(5)
                          .fill(null)
                          .map(() => Array(5).fill(0)),
                        infiniteRays: Array(8).fill(false),
                        canJump: false,
                      }
                    : viewMovement.specialFirstMovement || {
                        pattern: Array(5)
                          .fill(null)
                          .map(() => Array(5).fill(0)),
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
                title={isEditMode ? '' : 'Special First Movement'}
                disabled={!isEditMode || !movement.specialFirstMovement}
              />
            </div>

            {/* Capture Move - Always visible, conditionally enabled */}
            <div
              className={
                !(isEditMode
                  ? movement.specialCaptureMovement
                  : viewMovement.specialCaptureMovement)
                  ? 'opacity-50'
                  : ''
              }
            >
              {isEditMode && (
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Checkbox
                    checked={!!movement.specialCaptureMovement}
                    onCheckedChange={checked =>
                      setMovement(prev => ({
                        ...prev,
                        ...(checked
                          ? {
                              specialCaptureMovement: {
                                pattern: Array(5)
                                  .fill(null)
                                  .map(() => Array(5).fill(0)),
                                infiniteRays: Array(8).fill(false),
                                canJump: false,
                              },
                            }
                          : { specialCaptureMovement: undefined }),
                      }))
                    }
                  />
                  <Label className="text-sm font-medium text-gray-700">
                    Special Capture Movement
                  </Label>
                </div>
              )}
              <MovementPattern
                data={
                  isEditMode
                    ? movement.specialCaptureMovement || {
                        pattern: Array(5)
                          .fill(null)
                          .map(() => Array(5).fill(0)),
                        infiniteRays: Array(8).fill(false),
                        canJump: false,
                      }
                    : viewMovement.specialCaptureMovement || {
                        pattern: Array(5)
                          .fill(null)
                          .map(() => Array(5).fill(0)),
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
                title={isEditMode ? '' : 'Special Capture Movement'}
                disabled={!isEditMode || !movement.specialCaptureMovement}
              />
            </div>
          </div>
        }
      />

      {/* Effects Section */}
      <PiecePropertySection
        sectionTitle="Effects"
        sectionCheckboxes={[]}
        sectionContent={
          isEditMode ? (
            <EffectsSection
              selectedEffects={effectTriggers}
              onEffectsChange={setEffectTriggers}
            />
          ) : (
            <div className="text-sm text-gray-600">
              {piece?.effects && piece.effects.length > 0
                ? `Active effects: ${piece.effects.map(e => e.name).join(', ')}`
                : 'No effects configured'}
            </div>
          )
        }
      />

      {/* Capture Restrictions Section */}
      <PiecePropertySection
        sectionTitle="Capture Restrictions"
        sectionCheckboxes={[]}
        sectionContent={
          isEditMode ? (
            <CaptureRestrictionsSection
              captureBlock={captureBlock}
              onCaptureBlockChange={newCaptureBlock => {
                console.log(
                  '🔍 [PIECE DETAILS] Capture block changed:',
                  newCaptureBlock
                );
                setCaptureBlock(newCaptureBlock);
              }}
              availablePieceTypes={allPieces?.map(p => p.name) || []}
            />
          ) : (
            <div className="text-sm text-gray-600">
              {piece?.metadata?.captureBlock?.blockRules &&
              piece.metadata.captureBlock.blockRules.length > 0
                ? `${piece.metadata.captureBlock.blockRules.length} restriction(s) configured`
                : 'No capture restrictions configured'}
            </div>
          )
        }
      />

      {/* Promotion Section */}
      <PiecePropertySection
        sectionTitle="Promotion"
        sectionCheckboxes={[
          <div key="can-promote" className="flex items-center gap-2">
            <Checkbox
              id="can-promote"
              checked={isEditMode ? canPromote : (piece?.can_promote ?? false)}
              onCheckedChange={checked => setCanPromote(checked === true)}
              disabled={!isEditMode}
            />
            <Label htmlFor="can-promote">Can Promote</Label>
          </div>,
        ]}
        sectionContent={
          isEditMode ? (
            <div className="space-y-4">
              <div>
                <h4 className="text-lg font-medium text-gray-900 mb-2">
                  Promotion Options
                </h4>
                <p className="text-sm text-gray-600 mb-4">
                  Select which pieces this piece can promote to when reaching
                  the opposite side of the board.
                </p>
              </div>

              <div className="flex items-center gap-4">
                <Button
                  onClick={() => setShowPromotionDrawer(true)}
                  variant="outline"
                  disabled={!canPromote}
                >
                  {promotionOptions.length > 0
                    ? `Edit Promotion Options (${promotionOptions.length})`
                    : 'Select Promotion Options'}
                </Button>
                {promotionOptions.length > 0 && (
                  <Button
                    onClick={() => setPromotionOptions([])}
                    variant="outline"
                    className="text-red-600 hover:text-red-700"
                  >
                    Clear All
                  </Button>
                )}
              </div>

              {promotionOptions.length > 0 && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Selected Promotion Options ({promotionOptions.length})
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {promotionOptions.map(pieceId => {
                      const promotionPiece = getPromotionPiece(pieceId);
                      return (
                        <div
                          key={pieceId}
                          className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-2 rounded-lg text-sm"
                        >
                          {promotionPiece && (
                            <>
                              <PieceImage pieceTypeId={pieceId} color="white" />
                              <span>{promotionPiece.name}</span>
                              <button
                                onClick={() => {
                                  setPromotionOptions(prev =>
                                    prev.filter(id => id !== pieceId)
                                  );
                                }}
                                className="ml-1 text-blue-600 hover:text-blue-800 font-bold"
                                type="button"
                              >
                                ×
                              </button>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {promotionOptions.length === 0 && canPromote && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <p className="text-sm text-gray-500 text-center">
                    No promotion options selected. Click the button above to
                    choose which pieces this piece can promote to.
                  </p>
                </div>
              )}

              {!canPromote && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <p className="text-sm text-gray-500 text-center">
                    Enable "Can Promote" to configure promotion options.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {piece?.can_promote &&
              piece.promotion_options &&
              piece.promotion_options.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-700">
                      Can promote to:
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {piece.promotion_options.map(pieceId => {
                      const promotionPiece = getPromotionPiece(pieceId);
                      return (
                        <div
                          key={pieceId}
                          className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-2 rounded-lg text-sm"
                        >
                          {promotionPiece && (
                            <>
                              <PieceImage pieceTypeId={pieceId} color="white" />
                              <span>{promotionPiece.name}</span>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : piece?.can_promote ? (
                <p className="text-sm text-gray-500">
                  No promotion options configured
                </p>
              ) : (
                <p className="text-sm text-gray-500">Cannot promote</p>
              )}
            </div>
          )
        }
      />

      <AssetDrawer
        open={showAssetDrawer}
        onClose={() => setShowAssetDrawer(false)}
        onAssetSelect={async assetId => {
          console.log('Asset selected:', assetId);
          if (!pieceId) {
            // No piece yet; store temporarily and include on first save
            setTempAssetId(assetId);
          } else {
            try {
              await updatePiece({
                id: pieceId,
                art_asset_id: assetId,
              });
              console.log('Piece updated with new asset');
            } catch (error) {
              console.error('Failed to update piece with new asset:', error);
              alert('Failed to update piece with new asset. Please try again.');
            }
          }
          setShowAssetDrawer(false);
        }}
        selectedAssetId={piece?.art_asset_id ?? tempAssetId}
      />

      <PiecesLibraryDrawer
        isOpen={showPromotionDrawer}
        onClose={() => setShowPromotionDrawer(false)}
        selectedPieces={promotionOptions}
        onSelectionChange={setPromotionOptions}
        title="Select Promotion Options"
        description="Choose which pieces this piece can promote to when reaching the opposite side of the board."
      />
    </div>
  );
};

export default PieceDetails;
