'use client';

import { useQuery } from 'convex/react';
import React, { useState, useMemo } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import PieceImage from './PieceImage';
import { Input } from './ui/input';
import { Button } from './ui/button';

interface PiecesLibraryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPieces: Id<'piece_types'>[];
  onSelectionChange: (pieceIds: Id<'piece_types'>[]) => void;
  title?: string;
  description?: string;
  // Given filter (non-overridable by user)
  givenFilter?: {
    kings?: boolean | null; // null = no restriction, true = kings only, false = non-kings only
    objects?: boolean | null; // null = no restriction, true = objects only, false = non-objects only
  };
  disableBulkSelections?: boolean;
  selectionType?:
    | 'all'
    | 'all_player_pieces'
    | 'all_object_pieces'
    | 'specific';
}

const PiecesLibraryDrawer: React.FC<PiecesLibraryDrawerProps> = ({
  isOpen,
  onClose,
  selectedPieces,
  onSelectionChange,
  title = 'Select Promotion Pieces',
  description = 'Choose which pieces this piece can promote to when reaching the opposite side of the board.',
  givenFilter,
  disableBulkSelections = false,
  selectionType,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [userFilterKings, setUserFilterKings] = useState<boolean | null>(null); // User's king filter
  const [userFilterObjects, setUserFilterObjects] = useState<boolean | null>(
    null
  ); // User's object filter

  const pieces = useQuery(api.pieces.list);

  // Handle initial bulk selection when drawer opens
  React.useEffect(() => {
    if (isOpen && pieces && selectionType && selectedPieces.length === 0) {
      let piecesToSelect: Id<'piece_types'>[] = [];

      switch (selectionType) {
        case 'all':
          piecesToSelect = pieces.map(piece => piece._id);
          break;
        case 'all_player_pieces':
          piecesToSelect = pieces
            .filter(piece => !piece.is_object_piece)
            .map(piece => piece._id);
          break;
        case 'all_object_pieces':
          piecesToSelect = pieces
            .filter(piece => piece.is_object_piece)
            .map(piece => piece._id);
          break;
        case 'specific':
        default:
          // No automatic selection for specific type
          break;
      }

      if (piecesToSelect.length > 0) {
        onSelectionChange(piecesToSelect);
      }
    }
  }, [isOpen, pieces, selectionType, selectedPieces.length, onSelectionChange]);

  // Get all unique tags from pieces
  const allTags = useMemo(() => {
    if (!pieces) return [];
    const tags = new Set<string>();
    pieces.forEach(piece => {
      if (piece.tags) {
        piece.tags.forEach(tag => tags.add(tag));
      }
    });
    return Array.from(tags).sort();
  }, [pieces]);

  // Filter pieces based on search term, selected tags, king filter, and object filter
  const filteredPieces = useMemo(() => {
    if (!pieces) return [];

    return pieces.filter(piece => {
      // Search term filter
      const matchesSearch =
        searchTerm === '' ||
        piece.name.toLowerCase().includes(searchTerm.toLowerCase());

      // Tag filter
      const matchesTags =
        selectedTags.length === 0 ||
        (piece.tags && selectedTags.some(tag => piece.tags?.includes(tag)));

      // Combined king filter (givenFilter + userFilter)
      const effectiveKingFilter = givenFilter?.kings ?? userFilterKings;
      const matchesKing =
        effectiveKingFilter === null ||
        (effectiveKingFilter === true && piece.is_king) ||
        (effectiveKingFilter === false && !piece.is_king);

      // Combined object filter (givenFilter + userFilter)
      const effectiveObjectFilter = givenFilter?.objects ?? userFilterObjects;
      const matchesObject =
        effectiveObjectFilter === null ||
        (effectiveObjectFilter === true && piece.is_object_piece) ||
        (effectiveObjectFilter === false && !piece.is_object_piece);

      return matchesSearch && matchesTags && matchesKing && matchesObject;
    });
  }, [
    pieces,
    searchTerm,
    selectedTags,
    givenFilter,
    userFilterKings,
    userFilterObjects,
  ]);

  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedTags([]);
    setUserFilterKings(null);
    setUserFilterObjects(null);
  };

  const handlePieceToggle = (pieceId: Id<'piece_types'>) => {
    const isSelected = selectedPieces.includes(pieceId);
    if (isSelected) {
      onSelectionChange(selectedPieces.filter(id => id !== pieceId));
    } else {
      onSelectionChange([...selectedPieces, pieceId]);
    }
  };

  const handleSelectAll = () => {
    if (!filteredPieces) return;
    if (selectedPieces.length === filteredPieces.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(filteredPieces.map(piece => piece._id));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="bg-opacity-50 fixed inset-0 z-50 flex items-center justify-center bg-black">
      <div className="mx-4 flex max-h-[80vh] w-full max-w-4xl flex-col rounded-lg bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 p-6">
          <div>
            <h3 className="text-xl font-semibold text-gray-800">{title}</h3>
            <p className="mt-1 text-sm text-gray-600">{description}</p>
          </div>
          <div className="flex items-center gap-2">
            {selectedPieces.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onSelectionChange([])}
                className="text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                Clear All
              </Button>
            )}
            <button
              onClick={onClose}
              className="rounded-lg p-2 transition-colors"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Filters */}
          <div className="space-y-4 border-b border-gray-200 p-4">
            {/* Search */}
            <div className="flex gap-2">
              <Input
                type="text"
                placeholder="Search pieces..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="flex-1"
              />
              {(searchTerm ||
                selectedTags.length > 0 ||
                userFilterKings !== null ||
                userFilterObjects !== null) && (
                <Button variant="outline" onClick={clearFilters} size="sm">
                  Clear
                </Button>
              )}
            </div>

            {/* Type Filters */}
            <div className="space-y-3">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Filter by type:
                </label>
                <div className="flex flex-wrap gap-2">
                  {/* King filter - only show if not restricted by givenFilter */}
                  {givenFilter?.kings === null && (
                    <>
                      <button
                        onClick={() =>
                          setUserFilterKings(
                            userFilterKings === true ? null : true
                          )
                        }
                        className={`rounded-full px-3 py-1 text-xs transition-colors ${
                          userFilterKings === true
                            ? 'bg-purple-500 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Kings Only
                      </button>
                      <button
                        onClick={() =>
                          setUserFilterKings(
                            userFilterKings === false ? null : false
                          )
                        }
                        className={`rounded-full px-3 py-1 text-xs transition-colors ${
                          userFilterKings === false
                            ? 'bg-purple-500 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Non-Kings Only
                      </button>
                    </>
                  )}

                  {/* Object filter - only show if not restricted by givenFilter */}
                  {givenFilter?.objects === null && (
                    <>
                      <button
                        onClick={() =>
                          setUserFilterObjects(
                            userFilterObjects === true ? null : true
                          )
                        }
                        className={`rounded-full px-3 py-1 text-xs transition-colors ${
                          userFilterObjects === true
                            ? 'bg-orange-500 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Objects Only
                      </button>
                      <button
                        onClick={() =>
                          setUserFilterObjects(
                            userFilterObjects === false ? null : false
                          )
                        }
                        className={`rounded-full px-3 py-1 text-xs transition-colors ${
                          userFilterObjects === false
                            ? 'bg-orange-500 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Non-Objects Only
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Tags */}
            {allTags.length > 0 && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Filter by tags:
                </label>
                <div className="flex flex-wrap gap-2">
                  {allTags.map(tag => (
                    <button
                      key={tag}
                      onClick={() => handleTagToggle(tag)}
                      className={`rounded-full px-2 py-1 text-xs transition-colors ${
                        selectedTags.includes(tag)
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="border-b border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                {!disableBulkSelections && (
                  <>
                    <button
                      onClick={handleSelectAll}
                      className="text-sm font-medium text-stone-600"
                    >
                      {filteredPieces &&
                      selectedPieces.length === filteredPieces.length
                        ? 'Deselect all'
                        : 'All pieces'}
                    </button>
                    <button
                      onClick={() => {
                        if (!pieces) return;
                        const playerPieces = pieces.filter(
                          piece => !piece.is_object_piece
                        );
                        onSelectionChange(playerPieces.map(piece => piece._id));
                      }}
                      className="text-sm font-medium text-blue-600 hover:text-blue-800"
                    >
                      All player pieces
                    </button>
                    <button
                      onClick={() => {
                        if (!pieces) return;
                        const objectPieces = pieces.filter(
                          piece => piece.is_object_piece
                        );
                        onSelectionChange(objectPieces.map(piece => piece._id));
                      }}
                      className="text-sm font-medium text-orange-600 hover:text-orange-800"
                    >
                      All object pieces
                    </button>
                  </>
                )}
                <span className="text-sm text-gray-500">
                  {selectedPieces.length} of {filteredPieces?.length || 0}{' '}
                  pieces selected
                </span>
              </div>
              <div className="text-sm text-gray-500">
                {selectedPieces.length > 0
                  ? `${selectedPieces.length} piece${selectedPieces.length === 1 ? '' : 's'} selected`
                  : 'No pieces selected'}
              </div>
            </div>
          </div>

          {/* Pieces Grid */}
          <div className="flex-1 overflow-y-auto p-6">
            {filteredPieces && filteredPieces.length > 0 ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                {filteredPieces.map(piece => {
                  const isSelected = selectedPieces.includes(piece._id);
                  return (
                    <div
                      key={piece._id}
                      className={`relative flex h-48 cursor-pointer flex-col rounded-lg border-2 p-4 transition-all duration-200 ${
                        isSelected
                          ? 'border-stone-500 bg-stone-50'
                          : 'border-gray-200'
                      }`}
                      onClick={() => handlePieceToggle(piece._id)}
                    >
                      {/* Selection indicator */}
                      <div
                        className={`absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                          isSelected
                            ? 'border-stone-500 bg-stone-500'
                            : 'border-gray-300'
                        }`}
                      >
                        {isSelected && (
                          <svg
                            className="h-3 w-3 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </div>

                      {/* Piece info */}
                      <div className="flex h-full flex-col items-center justify-between text-center">
                        {/* Piece icon/artwork */}
                        <div className="flex flex-1 items-center justify-center">
                          <PieceImage pieceTypeId={piece._id} color="white" />
                        </div>

                        {/* Piece name */}
                        <h4 className="mb-2 text-sm font-medium text-gray-900">
                          {piece.name}
                        </h4>

                        {/* Piece type indicator */}
                        <div className="flex flex-wrap items-center justify-center gap-1 text-xs text-gray-500">
                          {piece.is_king && (
                            <span className="rounded bg-purple-100 px-2 py-1 text-purple-700">
                              King
                            </span>
                          )}
                          {piece.can_promote && (
                            <span className="rounded bg-blue-100 px-2 py-1 text-blue-700">
                              Promotable
                            </span>
                          )}
                          {piece.tags &&
                            piece.tags.slice(0, 2).map((tag, index) => (
                              <span
                                key={index}
                                className="rounded bg-green-100 px-2 py-1 text-green-700"
                              >
                                {tag}
                              </span>
                            ))}
                          {piece.tags && piece.tags.length > 2 && (
                            <span className="rounded bg-gray-100 px-2 py-1 text-gray-600">
                              +{piece.tags.length - 2}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 text-center">
                <div className="mb-4 text-gray-400">
                  <svg
                    className="mx-auto h-16 w-16"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1}
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                    />
                  </svg>
                </div>
                <h3 className="mb-2 text-lg font-medium text-gray-900">
                  {pieces && pieces.length > 0
                    ? 'No pieces match your filters'
                    : 'No Pieces Available'}
                </h3>
                <p className="mb-4 text-gray-500">
                  {pieces && pieces.length > 0
                    ? 'Try adjusting your search term or selected tags'
                    : 'Create some pieces first to set up promotion options.'}
                </p>
                {pieces && pieces.length > 0 && (
                  <Button onClick={clearFilters} variant="outline">
                    Clear Filters
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-gray-200 p-6">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onClose}
            className="rounded-lg bg-stone-600 px-4 py-2 font-medium text-white transition-colors"
          >
            Done ({selectedPieces.length})
          </button>
        </div>
      </div>
    </div>
  );
};

export default PiecesLibraryDrawer;
