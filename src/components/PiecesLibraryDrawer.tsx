'use client';

import { useQuery } from 'convex/react';
import React, { useState, useMemo } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import PieceImage from './PieceImage';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import Icon from './Icon';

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

  const normalizedGivenFilter = useMemo(() => {
    if (!givenFilter) return null;

    return {
      kings: typeof givenFilter.kings === 'boolean' ? givenFilter.kings : null,
      objects:
        typeof givenFilter.objects === 'boolean' ? givenFilter.objects : null,
    };
  }, [givenFilter]);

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

  // Filter pieces based on search term, selected tags, and given filter
  const filteredPieces = useMemo(() => {
    if (!pieces) return [];

    console.log('PiecesLibraryDrawer filteredPieces debug:', {
      totalPieces: pieces.length,
      givenFilter,
      piecesWithKings: pieces
        .filter(p => p.is_king)
        .map(p => ({
          name: p.name,
          is_king: p.is_king,
          is_object_piece: p.is_object_piece,
        })),
    });

    return pieces.filter(piece => {
      // Given filter (non-overridable by user) - applied first
      const matchesGivenFilter = (() => {
        if (!normalizedGivenFilter) return true;

        // Kings filter
        if (normalizedGivenFilter.kings !== null) {
          if (normalizedGivenFilter.kings && !piece.is_king) return false;
          if (!normalizedGivenFilter.kings && piece.is_king) return false;
        }

        // Objects filter
        if (normalizedGivenFilter.objects !== null) {
          if (normalizedGivenFilter.objects && !piece.is_object_piece)
            return false;
          if (!normalizedGivenFilter.objects && piece.is_object_piece)
            return false;
        }

        return true;
      })();

      if (!matchesGivenFilter) return false;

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
  }, [pieces, searchTerm, selectedTags, normalizedGivenFilter]);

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

  // Helper function to apply given filter to pieces
  const applyGivenFilter = (piecesToFilter: typeof pieces) => {
    if (!piecesToFilter || !normalizedGivenFilter) return piecesToFilter;

    return piecesToFilter.filter(piece => {
      // Kings filter
      if (normalizedGivenFilter.kings !== null) {
        if (normalizedGivenFilter.kings && !piece.is_king) return false;
        if (!normalizedGivenFilter.kings && piece.is_king) return false;
      }

      // Objects filter
      if (normalizedGivenFilter.objects !== null) {
        if (normalizedGivenFilter.objects && !piece.is_object_piece)
          return false;
        if (!normalizedGivenFilter.objects && piece.is_object_piece)
          return false;
      }

      return true;
    });
  };

  const handleSelectAll = () => {
    if (!pieces) return;
    const filteredPieces = applyGivenFilter(pieces);
    if (!filteredPieces) return;
    onSelectionChange(filteredPieces.map(piece => piece._id));
  };

  const handleSelectAllPlayerPieces = () => {
    if (!pieces) return;
    // For "All Player Pieces", ignore the king filter since kings are player pieces
    // Only apply the objects filter to exclude object pieces
    let filteredPieces = pieces;
    if (normalizedGivenFilter && normalizedGivenFilter.objects !== null) {
      filteredPieces = pieces.filter(piece => {
        if (normalizedGivenFilter.objects && !piece.is_object_piece)
          return false;
        if (!normalizedGivenFilter.objects && piece.is_object_piece)
          return false;
        return true;
      });
    }

    const playerPieces = filteredPieces.filter(piece => !piece.is_object_piece);

    // Check which pieces are being filtered out
    const allPlayerPieces = pieces.filter(piece => !piece.is_object_piece);
    const missingPlayerPieces = allPlayerPieces.filter(
      piece => !filteredPieces.includes(piece)
    );

    console.log('handleSelectAllPlayerPieces debug:', {
      totalPieces: pieces.length,
      allPlayerPieces: allPlayerPieces.length,
      filteredPieces: filteredPieces.length,
      playerPieces: playerPieces.length,
      givenFilter,
      missingPlayerPieces: missingPlayerPieces.map(p => ({
        name: p.name,
        is_king: p.is_king,
        is_object_piece: p.is_object_piece,
      })),
      playerPieceNames: playerPieces.map(p => ({
        name: p.name,
        is_king: p.is_king,
        is_object_piece: p.is_object_piece,
      })),
    });

    onSelectionChange(playerPieces.map(piece => piece._id));
  };

  const handleSelectAllObjectPieces = () => {
    if (!pieces) return;
    // First apply givenFilter to all pieces, then get object pieces from the filtered set
    const filteredPieces = applyGivenFilter(pieces);
    if (!filteredPieces || filteredPieces.length === 0) return;
    const objectPieces = filteredPieces.filter(piece => piece.is_object_piece);
    onSelectionChange(objectPieces.map(piece => piece._id));
  };

  const handleSelectAllFiltered = () => {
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
        <div className="flex flex-1 flex-col gap-4 overflow-hidden">
          {/* Filters */}
          <div className="space-y-4 border-gray-200 px-4 pt-4">
            {/* Filter Toggle Buttons */}
            <div className="flex gap-2">
              {/* Search Button */}
              <Button
                variant={activeFilter === 'search' ? 'dark' : 'link'}
                onClick={toggleSearch}
                className="flex !aspect-auto min-w-[44px] items-center gap-2 px-3 py-2"
              >
                <Icon name="search" alt="Search" />
              </Button>

              {/* Tags Button */}
              <Button
                variant={activeFilter === 'tags' ? 'dark' : 'link'}
                onClick={toggleTags}
                className="flex !aspect-auto min-w-[44px] items-center gap-2 px-3 py-2"
              >
                <Icon name="tag" alt="Tags" />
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

          {/* Bulk Selection Buttons - only show when bulk selections are enabled */}
          {!disableBulkSelections &&
            pieces &&
            pieces.length > 0 &&
            (() => {
              // Determine which bulk selection buttons to show based on givenFilter
              const hasObjectRestriction =
                normalizedGivenFilter !== null &&
                normalizedGivenFilter.objects !== null;
              const hasKingRestriction =
                normalizedGivenFilter !== null &&
                normalizedGivenFilter.kings !== null;
              const isObjectsOnly = normalizedGivenFilter?.objects === true;
              const filteredByGivenFilter = applyGivenFilter(pieces) ?? [];

              // Helper function to check if pieces of a type exist after applying given filter
              const hasPlayerPieces = filteredByGivenFilter.some(
                piece => !piece.is_object_piece
              );
              const hasObjectPieces = filteredByGivenFilter.some(
                piece => piece.is_object_piece
              );

              return (
                <div className="border-gray-200 px-4 pb-4">
                  <div className="flex flex-wrap gap-2">
                    {/* Show "All Pieces" only when no specific restrictions are applied */}
                    {!hasObjectRestriction &&
                      !hasKingRestriction &&
                      filteredByGivenFilter.length > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleSelectAll}
                          className="bg-paper-grey text-gray-700 hover:bg-gray-300"
                        >
                          All Pieces
                        </Button>
                      )}

                    {/* Show "All Player Pieces" only when no object restriction */}
                    {!hasObjectRestriction && hasPlayerPieces && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSelectAllPlayerPieces}
                        className="bg-paper-grey text-gray-700 hover:bg-gray-300"
                      >
                        All Player Pieces
                      </Button>
                    )}

                    {/* Show "All Object Pieces" only when no object restriction */}
                    {!hasObjectRestriction && hasObjectPieces && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSelectAllObjectPieces}
                        className="bg-paper-grey text-gray-700 hover:bg-gray-300"
                      >
                        All Object Pieces
                      </Button>
                    )}

                    {/* Show contextual "Select All" when there are specific restrictions */}
                    {hasObjectRestriction && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={
                          isObjectsOnly
                            ? handleSelectAllObjectPieces
                            : handleSelectAllPlayerPieces
                        }
                        className="bg-paper-grey text-gray-700 hover:bg-gray-300"
                      >
                        {isObjectsOnly
                          ? 'All Object Pieces'
                          : 'All Player Pieces'}
                      </Button>
                    )}

                    {/* Show "Select All Filtered" when there are active filters */}
                    {(searchTerm || selectedTags.length > 0) &&
                      filteredPieces &&
                      filteredPieces.length > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleSelectAllFiltered}
                          className="bg-blue-100 text-blue-700 hover:bg-blue-200"
                        >
                          {selectedPieces.length === filteredPieces.length
                            ? 'Deselect Filtered'
                            : `Select All Filtered (${filteredPieces.length})`}
                        </Button>
                      )}
                  </div>
                </div>
              );
            })()}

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
                      className={`relative flex h-48 w-full cursor-pointer flex-col p-4 transition-all duration-200 ${
                        !isSelected ? 'opacity-40' : ''
                      }`}
                      onClick={() => handlePieceToggle(piece._id)}
                    >
                      {/* Selection indicator */}
                      <div className="absolute top-2 right-2">
                        <Checkbox checked={isSelected} />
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
