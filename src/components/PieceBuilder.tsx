'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback, useEffect } from 'react';

import EffectsTab from './EffectsTab';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

interface PieceBuilderProps {
  pieceId?: Id<'piece_types'> | null;
  onClose: () => void;
  onSave: () => void;
}

interface MovementPattern {
  pattern: number[][];
  infiniteRays: boolean;
  canJump: boolean;
  firstMove?: number[][];
}

const PieceBuilder: React.FC<PieceBuilderProps> = ({
  pieceId,
  onClose,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<'movement' | 'art' | 'effects'>(
    'movement'
  );
  const [name, setName] = useState('');
  const [isKing, setIsKing] = useState(false);
  const [movement, setMovement] = useState<MovementPattern>({
    pattern: Array(5)
      .fill(null)
      .map(() => Array(5).fill(0)),
    infiniteRays: false,
    canJump: false,
  });
  const [effectTriggers, setEffectTriggers] = useState<string[]>([]);
  const [artAssetId, setArtAssetId] = useState<Id<'assets'> | undefined>();

  const existingPiece = useQuery(
    api.pieces.get,
    pieceId ? { id: pieceId } : 'skip'
  );
  const createPiece = useMutation(api.pieces.create);
  const updatePiece = useMutation(api.pieces.update);

  // Load existing piece data
  useEffect(() => {
    if (existingPiece) {
      setName(existingPiece.name);
      setIsKing(existingPiece.is_king);
      setMovement(existingPiece.movement);
      setEffectTriggers(existingPiece.effect_triggers);
      setArtAssetId(existingPiece.art_asset_id);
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

  const handleSave = async () => {
    if (!name.trim()) {
      alert('Please enter a piece name');
      return;
    }

    try {
      const pieceData = {
        name: name.trim(),
        movement,
        art_asset_id: artAssetId,
        effect_triggers: effectTriggers,
        is_king: isKing,
      };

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
            className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg transition-colors font-medium"
          >
            {pieceId ? 'Update Piece' : 'Create Piece'}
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
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() =>
                  setActiveTab(tab.id as 'movement' | 'art' | 'effects')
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
                </div>

                {/* Movement Options */}
                <div className="space-y-6">
                  <div>
                    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                      Movement Options
                    </h4>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Infinite Rays
                          </label>
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            Can move indefinitely in 8 directions until blocked
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={movement.infiniteRays}
                          onChange={e =>
                            setMovement(prev => ({
                              ...prev,
                              infiniteRays: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 text-amber-600 bg-gray-100 border-gray-300 rounded focus:ring-amber-500 dark:focus:ring-amber-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                        />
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
                              firstMove: e.target.checked
                                ? Array(5)
                                    .fill(null)
                                    .map(() => Array(5).fill(0))
                                : undefined,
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
                          {movement.infiniteRays ? 'Yes' : 'No'}
                        </p>
                        <p>
                          <strong>Can Jump:</strong>{' '}
                          {movement.canJump ? 'Yes' : 'No'}
                        </p>
                        <p>
                          <strong>First Move:</strong>{' '}
                          {movement.firstMove ? 'Special' : 'Normal'}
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
                  Upload custom artwork or use the default piece symbol.
                </p>
              </div>

              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center">
                <div className="w-32 h-32 bg-white dark:bg-gray-600 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <span className="text-6xl">{isKing ? '♔' : '♟️'}</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Art upload feature will be implemented in a future update
                </p>
                <button
                  disabled
                  className="bg-gray-200 dark:bg-gray-600 text-gray-500 dark:text-gray-400 px-4 py-2 rounded-lg cursor-not-allowed"
                >
                  Upload Artwork (Coming Soon)
                </button>
              </div>
            </div>
          )}

          {/* Effects Tab */}
          {activeTab === 'effects' && (
            <EffectsTab
              selectedEffects={effectTriggers}
              onEffectsChange={setEffectTriggers}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default PieceBuilder;
