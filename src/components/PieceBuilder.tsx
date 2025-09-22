'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useEffect } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import AssetDrawer from './AssetDrawer';
import EffectsTab from './EffectsTab';
import MovementPattern from './MovementPattern';
import PiecesLibraryDrawer from './PiecesLibraryDrawer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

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
    'movement' | 'effects' | 'promotion' | 'settings'
  >('movement');
  const [name, setName] = useState('');
  const [isKing, setIsKing] = useState(false);

  // Generate unique IDs for form elements
  const uniqueId = pieceId
    ? `piece-${pieceId}`
    : `piece-new-${Math.random().toString(36).substr(2, 9)}`;
  const pieceNameId = `pieceName-${uniqueId}`;
  const isKingId = `isKing-${uniqueId}`;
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
  const [canPromote, setCanPromote] = useState(false);
  const [promotionOptions, setPromotionOptions] = useState<Id<'piece_types'>[]>(
    []
  );
  const [showPromotionDrawer, setShowPromotionDrawer] = useState(false);
  const [showAssetDrawer, setShowAssetDrawer] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');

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
      setTags(existingPiece.tags || []);
    }
  }, [existingPiece]);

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
        ...(tags.length > 0 && { tags: tags }),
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
          <Button onClick={handleSave}>
            {pieceId ? 'Update Piece' : 'Create Piece'}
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
              <Label htmlFor={pieceNameId}>Piece Name</Label>
              <Input
                id={pieceNameId}
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Enter piece name"
                className="mt-2"
              />
            </div>

            <div className="flex items-center gap-3">
              <Checkbox
                id={isKingId}
                checked={isKing}
                onCheckedChange={e => setIsKing(!!e)}
              />
              <Label htmlFor={isKingId} className="text-sm font-medium">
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
            setActiveTab(
              value as 'movement' | 'effects' | 'promotion' | 'settings'
            )
          }
        >
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="movement">Movement</TabsTrigger>
            <TabsTrigger value="effects">Effects</TabsTrigger>
            <TabsTrigger value="promotion">Promotion</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="movement" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* 5x5 Pattern */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-lg font-medium text-gray-900 mb-2">
                    7x7 Movement Pattern
                  </h4>
                  <p className="text-sm text-gray-600 mb-4">
                    Define where this piece can move. The inner 5x5 grid is for
                    normal movement, and the outer layer handles infinite ray
                    movement in 8 directions.
                  </p>
                </div>

                <MovementPattern
                  data={movement.baseMovement}
                  onChange={data =>
                    setMovement(prev => ({
                      ...prev,
                      baseMovement: data,
                    }))
                  }
                  title="Normal Movement"
                  uniqueId={`base-${uniqueId}`}
                />

                {movement.specialFirstMovement && (
                  <div className="mt-6">
                    <MovementPattern
                      data={movement.specialFirstMovement}
                      onChange={data =>
                        setMovement(prev => ({
                          ...prev,
                          specialFirstMovement: data,
                        }))
                      }
                      title="First Move Only"
                      uniqueId={`first-${uniqueId}`}
                    />
                  </div>
                )}

                {movement.specialCaptureMovement && (
                  <div className="mt-6">
                    <MovementPattern
                      data={movement.specialCaptureMovement}
                      onChange={data =>
                        setMovement(prev => ({
                          ...prev,
                          specialCaptureMovement: data,
                        }))
                      }
                      title="Capture Pattern"
                      uniqueId={`capture-${uniqueId}`}
                    />
                  </div>
                )}
              </div>

              {/* Special Movement Options */}
              <div className="space-y-6">
                <div>
                  <h4 className="text-lg font-medium text-gray-900 mb-4">
                    Special Movement Options
                  </h4>

                  <div className="space-y-4">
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

                {/* Preview */}
                <div>
                  <h4 className="text-lg font-medium text-gray-900 mb-3">
                    Preview
                  </h4>

                  {/* Piece Visual */}
                  <div className="mb-4">
                    <h5 className="text-sm font-medium text-gray-700 mb-2">
                      Piece Visual (Click to change)
                    </h5>
                    <div className="relative group">
                      <button
                        type="button"
                        className="w-full cursor-pointer border-none bg-transparent p-0"
                        onClick={() => {
                          console.log('Piece visual container clicked!', {
                            showAssetDrawer,
                          });
                          setShowAssetDrawer(true);
                          console.log('After setShowAssetDrawer(true)');
                        }}
                      >
                        <div className="flex gap-4 justify-center">
                          <div className="flex flex-col items-center">
                            <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 group-hover:border-gray-400 transition-colors group-hover:bg-gray-200">
                              {existingAsset ? (
                                <img
                                  src={
                                    existingAsset.thumb_128_url ||
                                    existingAsset.thumb_256_url ||
                                    existingAsset.url
                                  }
                                  alt="Piece artwork"
                                  className="w-full h-full object-contain rounded pointer-events-none"
                                />
                              ) : (
                                <span className="text-2xl text-gray-400 pointer-events-none">
                                  {isKing ? '♔' : '♟️'}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-center text-gray-500 mt-1 pointer-events-none">
                              White
                            </p>
                          </div>
                          <div className="flex flex-col items-center">
                            <div className="w-16 h-16 bg-gray-800 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-600 group-hover:border-gray-500 transition-colors group-hover:bg-gray-700">
                              {existingAsset ? (
                                <img
                                  src={
                                    existingAsset.thumb_128_url ||
                                    existingAsset.thumb_256_url ||
                                    existingAsset.url
                                  }
                                  alt="Piece artwork"
                                  className="w-full h-full object-contain rounded pointer-events-none"
                                />
                              ) : (
                                <span className="text-2xl text-gray-200 pointer-events-none">
                                  {isKing ? '♔' : '♟️'}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-center text-gray-500 mt-1 pointer-events-none">
                              Black
                            </p>
                          </div>
                        </div>
                      </button>

                      {/* Pencil Edit Icon */}
                      <div className="mt-2 text-center">
                        <div className="bg-blue-500 text-white rounded-full p-1.5 shadow-lg inline-block">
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
                        <p className="text-xs text-gray-500 mt-1">
                          Click to edit
                        </p>
                      </div>
                    </div>
                  </div>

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
                        {movement.baseMovement.infiniteRays.filter(ray => ray)
                          .length > 0
                          ? `${movement.baseMovement.infiniteRays.filter(ray => ray).length} directions`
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
                            {movement.specialFirstMovement.infiniteRays.filter(
                              ray => ray
                            ).length > 0
                              ? `${movement.specialFirstMovement.infiniteRays.filter(ray => ray).length} directions`
                              : 'None'}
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
                            {movement.specialCaptureMovement.infiniteRays.filter(
                              ray => ray
                            ).length > 0
                              ? `${movement.specialCaptureMovement.infiniteRays.filter(ray => ray).length} directions`
                              : 'None'}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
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

          <TabsContent value="settings" className="space-y-6">
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-medium text-gray-900 mb-2">
                  Piece Tags
                </h4>
                <p className="text-sm text-gray-600 mb-6">
                  Add tags to categorize and filter this piece in the library.
                </p>
              </div>

              {/* Tag Input */}
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    type="text"
                    value={newTag}
                    onChange={e => setNewTag(e.target.value)}
                    placeholder="Enter a tag name"
                    onKeyPress={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newTag.trim() && !tags.includes(newTag.trim())) {
                          setTags([...tags, newTag.trim()]);
                          setNewTag('');
                        }
                      }
                    }}
                    className="flex-1"
                  />
                  <Button
                    onClick={() => {
                      if (newTag.trim() && !tags.includes(newTag.trim())) {
                        setTags([...tags, newTag.trim()]);
                        setNewTag('');
                      }
                    }}
                    disabled={!newTag.trim() || tags.includes(newTag.trim())}
                    variant="outline"
                  >
                    Add Tag
                  </Button>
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

      <AssetDrawer
        open={showAssetDrawer}
        onClose={() => {
          console.log('AssetDrawer onClose called');
          setShowAssetDrawer(false);
        }}
        onAssetSelect={assetId => {
          console.log('Asset selected:', assetId);
          setArtAssetId(assetId);
          setShowAssetDrawer(false);
        }}
        selectedAssetId={artAssetId}
      />
    </div>
  );
};

export default PieceBuilder;
