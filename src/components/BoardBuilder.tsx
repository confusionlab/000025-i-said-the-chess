'use client';

import React, {
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { useCachedPieces } from '@/hooks/useLibraryState';
import { NavHeader } from './NavHeader';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import BoardNameDisplay from './shared/BoardNameDisplay';
import BoardSizeDisplay from './shared/BoardSizeDisplay';
import BoardRendererDisplay from './shared/BoardRendererDisplay';
import PiecesLibraryDisplay from './shared/PiecesLibraryDisplay';
import ValidationErrorsDisplay from './shared/ValidationErrorsDisplay';
import Icon from './Icon';

interface BoardLayout {
  square: string;
  piece_type_id: Id<'piece_types'>;
  color: 'white' | 'black' | 'neutral';
  initial_status?: string;
}

interface BoardSize {
  rows: number;
  cols: number;
}

interface BoardType {
  _id: Id<'boards'>;
  name: string;
  size: BoardSize;
  layout: BoardLayout[];
}

interface PieceType {
  _id: Id<'piece_types'>;
  name: string;
  is_object_piece: boolean;
  is_king: boolean;
  effects?: Array<{
    id: string;
    name: string;
    trigger: {
      event: string;
      condition?: any;
    };
    commands: Array<{
      command: string;
      params?: any;
    }>;
    priority?: number;
  }>;
}

function parseGoToSquareDestination(params: any): string | null {
  if (!params) return null;

  const rawDestination =
    (typeof params.destination === 'string' && params.destination) ||
    (typeof params.square === 'string' && params.square) ||
    (params.file !== undefined || params.rank !== undefined
      ? `${params.file || ''}${params.rank || ''}`
      : '');

  const destinationMatch = rawDestination
    .toString()
    .trim()
    .toLowerCase()
    .match(/^([a-l])(1[0-2]|[1-9])$/);

  if (!destinationMatch) return null;
  return `${destinationMatch[1]}${destinationMatch[2]}`;
}

interface BoardBuilderProps {
  board?: BoardType; // If provided, we're editing; if not, we're creating
  availablePieces?: PieceType[];
  onCancel?: () => void;
  onSave?: () => void;
  onDataChange?: (data: any) => void; // Callback to notify parent of data changes
  className?: string;
}

const BoardBuilder: React.FC<BoardBuilderProps> = ({
  board,
  availablePieces: propAvailablePieces = [],
  onCancel,
  onSave,
  onDataChange,
  className = '',
}) => {
  // Use cached pieces if no pieces provided
  const { pieces: cachedPieces } = useCachedPieces();
  const availablePieces =
    propAvailablePieces.length > 0 ? propAvailablePieces : cachedPieces;
  // State for editing
  const [name, setName] = useState('');
  const [boardSize, setBoardSize] = useState<BoardSize>({ rows: 8, cols: 8 });
  const [layout, setLayout] = useState<BoardLayout[]>([]);
  const [draggedPiece, setDraggedPiece] = useState<{
    pieceTypeId: Id<'piece_types'>;
    color: 'white' | 'black' | 'neutral';
  } | null>(null);

  // Filter state for pieces library
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [activeFilter, setActiveFilter] = useState<'none' | 'search' | 'tags'>(
    'none'
  );

  // Use refs to maintain state across re-renders
  const draggedPieceRef = useRef<{
    pieceTypeId: Id<'piece_types'>;
    color: 'white' | 'black' | 'neutral';
  } | null>(null);
  const layoutRef = useRef<BoardLayout[]>([]);
  const occupiedSquaresRef = useRef<Set<string>>(new Set());

  // Initialize layout ref on mount
  useEffect(() => {
    layoutRef.current = layout;
  }, []);

  // Keep occupied squares in sync with layout changes
  useEffect(() => {
    const next = new Set<string>();
    for (const piece of layout) next.add(piece.square);
    occupiedSquaresRef.current = next;
  }, [layout]);

  // Load existing board data when editing
  useEffect(() => {
    if (board) {
      setName(board.name);
      setBoardSize(board.size);
      setLayout(board.layout);
    }
  }, [board]);

  // Validate board layout
  const validationErrors = (() => {
    const errors: string[] = [];

    if (!name.trim()) {
      errors.push('Board name is required');
    }

    if (boardSize.rows < 4 || boardSize.cols < 4) {
      errors.push('Board must be at least 4×4');
    }

    if (boardSize.rows > 12 || boardSize.cols > 12) {
      errors.push('Board cannot be larger than 12×12');
    }

    // Board must have at least one piece
    if (layout.length === 0) {
      errors.push('Board must have at least one piece');
    }

    // Check for exactly one king per color (only for white and black pieces)
    if (availablePieces && layout.length > 0) {
      for (const color of ['white', 'black'] as const) {
        const colorKings = layout.filter(piece => {
          const pieceType = availablePieces.find(
            p => p._id === piece.piece_type_id
          );
          return piece.color === color && pieceType?.is_king;
        });

        if (colorKings.length === 0) {
          errors.push(`Board must have exactly one ${color} king`);
        } else if (colorKings.length > 1) {
          errors.push(`Board must have only one ${color} king`);
        }
      }

      const usedPieceTypeIds = new Set(
        layout.map(piece => piece.piece_type_id.toString())
      );
      const maxFile =
        boardSize.cols > 0
          ? String.fromCharCode('a'.charCodeAt(0) + boardSize.cols - 1)
          : 'a';

      for (const pieceType of availablePieces) {
        if (!usedPieceTypeIds.has(pieceType._id.toString())) {
          continue;
        }

        const effects = pieceType.effects || [];
        for (const effect of effects) {
          const commands = effect.commands || [];
          for (const command of commands) {
            if (command.command !== 'GoToSquare') {
              continue;
            }

            const destination = parseGoToSquareDestination(command.params);
            if (!destination) {
              errors.push(
                `${pieceType.name} has an invalid GoToSquare destination`
              );
              continue;
            }

            const destinationFile = destination[0] || 'a';
            const destinationRank = parseInt(destination.slice(1), 10);
            const fileIndex =
              destinationFile.charCodeAt(0) - 'a'.charCodeAt(0) + 1;

            if (fileIndex > boardSize.cols || destinationRank > boardSize.rows) {
              errors.push(
                `${pieceType.name} has GoToSquare to ${destination}, outside ${maxFile}${boardSize.rows}`
              );
            }
          }
        }
      }
    }

    return errors;
  })();

  // Handle square click - use functional state update to get current state
  const handleSquareClick = useCallback((square: string) => {
    const currentDraggedPiece = draggedPieceRef.current;
    const isOccupied = occupiedSquaresRef.current.has(square);

    if (isOccupied) {
      // Remove immediately and sync both state and ref
      occupiedSquaresRef.current.delete(square);
      setLayout(prev => prev.filter(piece => piece.square !== square));
      return;
    }

    if (currentDraggedPiece) {
      // Add immediately and sync both state and ref
      occupiedSquaresRef.current.add(square);
      const newPiece: BoardLayout = {
        square,
        piece_type_id: currentDraggedPiece.pieceTypeId,
        color: currentDraggedPiece.color,
      };
      setLayout(prev => [...prev, newPiece]);
    }
  }, []);

  // Handle piece drag start
  const handlePieceDragStart = useCallback(
    (pieceTypeId: Id<'piece_types'>, color: 'white' | 'black' | 'neutral') => {
      const piece = { pieceTypeId, color };
      setDraggedPiece(piece);
      draggedPieceRef.current = piece;
    },
    []
  );

  // Notify parent of data changes
  useEffect(() => {
    if (onDataChange) {
      const boardData = {
        name: name.trim(),
        size: boardSize,
        layout,
      };

      onDataChange(boardData);
    }
  }, [name, boardSize, layout, onDataChange]);

  // Get all unique tags from pieces
  const allTags = useMemo(() => {
    if (!availablePieces) return [];
    const tags = new Set<string>();
    availablePieces.forEach((piece: any) => {
      if (piece.tags) {
        piece.tags.forEach((tag: string) => tags.add(tag));
      }
    });
    return Array.from(tags).sort();
  }, [availablePieces]);

  // Get special type filters (king, object, player)
  const specialTypeFilters = useMemo(() => {
    if (!availablePieces) return [];
    const filters = [];

    // Check if any pieces are kings
    if (availablePieces.some((piece: any) => piece.is_king)) {
      filters.push('king');
    }

    // Check if any pieces are object pieces
    if (availablePieces.some((piece: any) => piece.is_object_piece)) {
      filters.push('object');
    }

    // Check if any pieces are player pieces (not object pieces)
    if (availablePieces.some((piece: any) => !piece.is_object_piece)) {
      filters.push('player');
    }

    return filters;
  }, [availablePieces]);

  // Filter pieces based on search term and selected tags
  const filteredPieces = useMemo(() => {
    if (!availablePieces) return [];

    return availablePieces.filter((piece: any) => {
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
  }, [availablePieces, searchTerm, selectedTags]);

  // Filter helper functions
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

  // Get highlighted squares for visual feedback
  const highlightedSquares = React.useMemo(() => {
    const squares: string[] = [];
    // No hover highlighting for touch-only interface
    return squares;
  }, []);

  return (
    <div
      className={`flex h-screen w-screen flex-col overflow-hidden ${className}`}
    >
      <NavHeader
        leftButton={
          <Button onClick={onCancel} variant="link">
            Cancel
          </Button>
        }
        rightButton={
          <Button onClick={onSave} variant="link">
            {board ? 'Save Changes' : 'Create Board'}
          </Button>
        }
      />

      {/* Title */}
      <div className="flex flex-shrink-0 flex-col items-center justify-center gap-8 pt-16">
        <BoardNameDisplay name={name} onChange={setName} isEditing={true} />
      </div>

      {/* Board Builder - Full Screen */}
      <div className="flex min-h-0 w-full flex-1 items-start justify-center px-4 py-8">
        <div className="flex h-full min-h-0 w-full gap-8">
          {/* Left Side - Board Configuration and Renderer */}
          <div className="flex h-full min-w-0 flex-1 flex-col items-center">
            {/* Board Configuration */}
            <div className="flex-shrink-0">
              <BoardSizeDisplay
                size={boardSize}
                onChange={setBoardSize}
                isEditing={true}
              />
            </div>

            <div className="flex-shrink-0">
              <ValidationErrorsDisplay errors={validationErrors} />
            </div>

            {/* Board Renderer - Takes remaining space */}
            <div className="min-h-0 w-full min-w-0 flex-1">
              <BoardRendererDisplay
                boardSize={boardSize}
                layout={layout}
                isEditing={true}
                highlightedSquares={highlightedSquares}
                onSquareClick={handleSquareClick}
                enableAnimations={false}
              />
            </div>
          </div>

          {/* Right Side - Pieces Library */}
          <div className="flex h-full min-h-0 w-80 min-w-80 flex-col">
            <Card className="flex h-full w-full flex-col">
              <CardHeader className="flex-shrink-0">
                <CardTitle>Pieces Library</CardTitle>
                {/* Filter Controls */}
                <div className="space-y-4">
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
              </CardHeader>
              <CardContent className="min-h-0 flex-1 overflow-y-auto">
                {!availablePieces || availablePieces.length === 0 ? (
                  <div className="py-8 text-center">
                    <div className="text-muted-foreground">
                      Loading pieces...
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Filtered Pieces Display */}
                    {filteredPieces && filteredPieces.length > 0 ? (
                      <PiecesLibraryDisplay
                        pieces={filteredPieces}
                        draggedPiece={draggedPiece}
                        onPieceDragStart={handlePieceDragStart}
                      />
                    ) : (
                      <div className="py-8 text-center">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-lg bg-gray-100">
                          <span className="text-2xl">♟️</span>
                        </div>
                        <h3 className="mb-2 text-sm font-medium text-gray-900">
                          {availablePieces && availablePieces.length > 0
                            ? 'No pieces match your filters'
                            : 'No pieces available'}
                        </h3>
                        <p className="mb-4 text-xs text-gray-600">
                          {availablePieces && availablePieces.length > 0
                            ? 'Try adjusting your search term or selected tags'
                            : 'No pieces are available'}
                        </p>
                        {availablePieces && availablePieces.length > 0 && (
                          <button
                            onClick={clearFilters}
                            className="rounded-lg bg-stone-600 px-4 py-1 text-xs font-medium text-white transition-colors"
                          >
                            Clear Filters
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BoardBuilder;
