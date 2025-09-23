'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import BoardNameDisplay from './shared/BoardNameDisplay';
import BoardSizeDisplay from './shared/BoardSizeDisplay';
import BoardRendererDisplay from './shared/BoardRendererDisplay';
import PiecesLibraryDisplay from './shared/PiecesLibraryDisplay';
import ValidationErrorsDisplay from './shared/ValidationErrorsDisplay';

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
}

interface BoardBuilderProps {
  board?: BoardType; // If provided, we're editing; if not, we're creating
  availablePieces?: PieceType[];
  onSave?: (boardData: any) => Promise<void>;
  onCancel?: () => void;
  className?: string;
}

const BoardBuilder: React.FC<BoardBuilderProps> = ({
  board,
  availablePieces = [],
  onSave,
  onCancel,
  className = '',
}) => {
  // State for editing
  const [name, setName] = useState('');
  const [boardSize, setBoardSize] = useState<BoardSize>({ rows: 8, cols: 8 });
  const [layout, setLayout] = useState<BoardLayout[]>([]);
  const [draggedPiece, setDraggedPiece] = useState<{
    pieceTypeId: Id<'piece_types'>;
    color: 'white' | 'black' | 'neutral';
  } | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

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
  const validateBoard = useCallback(() => {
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
    }

    setValidationErrors(errors);
    return errors.length === 0;
  }, [name, boardSize, layout, availablePieces]);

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

  // Handle save
  const handleSave = useCallback(async () => {
    if (!validateBoard()) {
      return;
    }

    try {
      const boardData = {
        name: name.trim(),
        size: boardSize,
        layout,
      };

      if (onSave) {
        await onSave(boardData);
      }
    } catch (error) {
      console.error('Error saving board:', error);
      alert('Failed to save board. Please try again.');
    }
  }, [name, boardSize, layout, onSave, validateBoard]);

  // Get highlighted squares for visual feedback
  const highlightedSquares = React.useMemo(() => {
    const squares: string[] = [];
    // No hover highlighting for touch-only interface
    return squares;
  }, []);

  return (
    <div className={className}>
      {/* Title */}
      <div className="flex flex-col items-center justify-center gap-8 pt-16">
        <BoardNameDisplay name={name} onChange={setName} isEditing={true} />
      </div>

      {/* Board Builder - Full Screen */}
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Side - Board Configuration and Renderer */}
          <div className="flex flex-col items-center gap-6">
            {/* Board Configuration */}
            <Card className="w-full">
              <CardHeader>
                <CardTitle>Board Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <BoardSizeDisplay
                  size={boardSize}
                  onChange={setBoardSize}
                  isEditing={true}
                />

                <ValidationErrorsDisplay errors={validationErrors} />
              </CardContent>
            </Card>

            {/* Board Renderer */}
            <Card className="w-full">
              <CardHeader>
                <CardTitle>Board Layout</CardTitle>
              </CardHeader>
              <CardContent>
                <BoardRendererDisplay
                  boardSize={boardSize}
                  layout={layout}
                  isEditing={true}
                  squareSize={48}
                  highlightedSquares={highlightedSquares}
                  onSquareClick={handleSquareClick}
                  enableAnimations={false}
                />
              </CardContent>
            </Card>
          </div>

          {/* Right Side - Pieces Library */}
          <div className="flex flex-col">
            <Card className="w-full h-fit">
              <CardHeader>
                <CardTitle>Pieces Library</CardTitle>
              </CardHeader>
              <CardContent>
                {!availablePieces || availablePieces.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-muted-foreground">
                      Loading pieces...
                    </div>
                  </div>
                ) : (
                  <PiecesLibraryDisplay
                    pieces={availablePieces}
                    draggedPiece={draggedPiece}
                    onPieceDragStart={handlePieceDragStart}
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center gap-4 p-8">
        <button
          onClick={onCancel}
          className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          {board ? 'Save Changes' : 'Create Board'}
        </button>
      </div>
    </div>
  );
};

export default BoardBuilder;
