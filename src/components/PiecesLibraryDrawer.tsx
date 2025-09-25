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
  const [activeFilter, setActiveFilter] = useState<'none' | 'search' | 'tags'>(
    'none'
  );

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

  // Get special type filters (king, object, player)
  const specialTypeFilters = useMemo(() => {
    if (!pieces) return [];
    const filters = [];

    // Check if any pieces are kings
    if (pieces.some(piece => piece.is_king)) {
      filters.push('king');
    }

    // Check if any pieces are object pieces
    if (pieces.some(piece => piece.is_object_piece)) {
      filters.push('object');
    }

    // Check if any pieces are player pieces (not object pieces)
    if (pieces.some(piece => !piece.is_object_piece)) {
      filters.push('player');
    }

    return filters;
  }, [pieces]);

  // Filter pieces based on search term and selected tags
  const filteredPieces = useMemo(() => {
    if (!pieces) return [];

    return pieces.filter(piece => {
      // Search term filter
      const matchesSearch =
        searchTerm === '' ||
        piece.name.toLowerCase().includes(searchTerm.toLowerCase());

      // Separate regular tags from special type filters
      const regularTags = selectedTags.filter(
        tag => tag !== 'king' && tag !== 'object' && tag !== 'player'
      );
      const specialTypes = selectedTags.filter(
        tag => tag === 'king' || tag === 'object' || tag === 'player'
      );

      // Regular tag filter
      const matchesRegularTags =
        regularTags.length === 0 ||
        (piece.tags && regularTags.some(tag => piece.tags?.includes(tag)));

      // Special type filter
      const matchesSpecialTypes =
        specialTypes.length === 0 ||
        specialTypes.some(tag => {
          if (tag === 'king') return piece.is_king;
          if (tag === 'object') return piece.is_object_piece;
          if (tag === 'player') return !piece.is_object_piece;
          return false;
        });

      return matchesSearch && matchesRegularTags && matchesSpecialTypes;
    });
  }, [pieces, searchTerm, selectedTags]);

  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedTags([]);
    setActiveFilter('none');
  };

  const toggleSearch = () => {
    if (activeFilter === 'search') {
      setActiveFilter('none');
      setSearchTerm('');
    } else {
      setActiveFilter('search');
      setSelectedTags([]); // Clear tags when switching to search
    }
  };

  const toggleTags = () => {
    if (activeFilter === 'tags') {
      setActiveFilter('none');
      setSelectedTags([]);
    } else {
      setActiveFilter('tags');
      setSearchTerm(''); // Clear search when switching to tags
    }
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
      <div className="bg-paper mx-4 flex max-h-[80vh] w-full max-w-4xl flex-col rounded-lg shadow-xl">
        {/* Content */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Filters */}
          <div className="space-y-4 border-gray-200 px-4 pt-4">
            {/* Filter Toggle Buttons */}
            <div className="flex">
              {/* Search Button */}
              <Button
                variant={activeFilter === 'search' ? 'dark' : 'link'}
                onClick={toggleSearch}
                className="flex items-center"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </Button>

              {/* Tags Button */}
              <Button
                variant={activeFilter === 'tags' ? 'dark' : 'link'}
                onClick={toggleTags}
                className="flex items-center"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                  />
                </svg>
              </Button>
            </div>

            {/* Search Input - only show when search is active */}
            {activeFilter === 'search' && (
              <div>
                <Input
                  type="text"
                  placeholder="Search pieces..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="bg-paper-grey text-md w-full border-none text-black outline-none"
                />
              </div>
            )}

            {/* Tags Filter - only show when tags is active */}
            {activeFilter === 'tags' &&
              (allTags.length > 0 || specialTypeFilters.length > 0) && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {/* Special type filters */}
                    {specialTypeFilters.map(filter => (
                      <button
                        key={filter}
                        onClick={() => handleTagToggle(filter)}
                        className={`rounded-full px-3 py-1 text-sm transition-colors ${
                          selectedTags.includes(filter)
                            ? 'bg-paper-dark text-white'
                            : 'bg-paper-grey text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        {filter.charAt(0).toUpperCase() + filter.slice(1)}
                      </button>
                    ))}
                    {/* Regular tags */}
                    {allTags.map(tag => (
                      <button
                        key={tag}
                        onClick={() => handleTagToggle(tag)}
                        className={`rounded-full px-3 py-1 text-sm transition-colors ${
                          selectedTags.includes(tag)
                            ? 'bg-paper-dark text-white'
                            : 'bg-paper-grey text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}
          </div>

          {/* Pieces Grid */}
          <div className="flex-1 overflow-y-auto p-6">
            {filteredPieces && filteredPieces.length > 0 ? (
              <div
                className="grid justify-items-center gap-4"
                style={{
                  gridTemplateColumns: 'repeat(auto-fill, minmax(144px, 1fr))',
                }}
              >
                {filteredPieces.map(piece => {
                  const isSelected = selectedPieces.includes(piece._id);
                  return (
                    <div
                      key={piece._id}
                      className={`relative flex h-48 w-full cursor-pointer flex-col rounded-lg border-2 p-4 transition-all duration-200 ${
                        isSelected
                          ? 'border-stone-500 bg-stone-50'
                          : 'border-gray-200 bg-white'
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
                        <h4 className="text-md mb-2 font-medium text-gray-900">
                          {piece.name}
                        </h4>

                        {/* Piece type indicator */}
                        <div className="flex flex-wrap items-center justify-center gap-1">
                          {piece.is_king && (
                            <span className="bg-paper-grey rounded-full px-3 py-1 text-xs text-gray-700">
                              King
                            </span>
                          )}
                          {piece.can_promote && (
                            <span className="bg-paper-grey rounded-full px-3 py-1 text-xs text-gray-700">
                              Promotable
                            </span>
                          )}
                          {piece.tags &&
                            piece.tags.slice(0, 2).map((tag, index) => (
                              <span
                                key={index}
                                className="bg-paper-grey rounded-full px-3 py-1 text-xs text-gray-700"
                              >
                                {tag}
                              </span>
                            ))}
                          {piece.tags && piece.tags.length > 2 && (
                            <span className="bg-paper-grey rounded-full px-3 py-1 text-xs text-gray-700">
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
                <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-gray-100">
                  <span className="text-4xl">♟️</span>
                </div>
                <h3 className="mb-2 text-lg font-medium text-gray-900">
                  {pieces && pieces.length > 0
                    ? 'No pieces match your filters'
                    : 'No Pieces Available'}
                </h3>
                <p className="mb-6 text-gray-600">
                  {pieces && pieces.length > 0
                    ? 'Try adjusting your search term or selected tags'
                    : 'Create some pieces first to set up promotion options.'}
                </p>
                {pieces && pieces.length > 0 ? (
                  <button
                    onClick={clearFilters}
                    className="rounded-lg bg-stone-600 px-6 py-2 font-medium text-white transition-colors"
                  >
                    Clear Filters
                  </button>
                ) : (
                  <button
                    onClick={onClose}
                    className="rounded-lg bg-stone-600 px-6 py-2 font-medium text-white transition-colors"
                  >
                    Close
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-gray-200 p-6">
          <div>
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
          </div>
          <div className="flex items-center gap-3">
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
    </div>
  );
};

export default PiecesLibraryDrawer;
