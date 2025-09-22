'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback, useRef, useEffect } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import BoardRenderer from './BoardRenderer';
import PieceImage from './PieceImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface BoardDetailsProps {
  boardId: Id<'boards'> | null;
  onClose: () => void;
  onEdit: (boardId: Id<'boards'>) => void;
  onPlay?: (boardId: Id<'boards'>) => void;
  onSave?: () => void;
  isEditMode?: boolean;
}

interface BoardLayout {
  square: string;
  piece_type_id: Id<'piece_types'>;
  color: 'white' | 'black';
  initial_status?: string;
}

interface BoardSize {
  rows: number;
  cols: number;
}

const BoardDetails: React.FC<BoardDetailsProps> = ({
  boardId,
  onClose,
  onEdit,
  onPlay,
  onSave,
  isEditMode = false,
}) => {
  // Edit mode state
  const [name, setName] = useState('');
  const [boardSize, setBoardSize] = useState<BoardSize>({ rows: 8, cols: 8 });
  const [layout, setLayout] = useState<BoardLayout[]>([]);
  const [draggedPiece, setDraggedPiece] = useState<{
    pieceTypeId: Id<'piece_types'>;
    color: 'white' | 'black';
  } | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Use refs to maintain state across re-renders
  const draggedPieceRef = useRef<{
    pieceTypeId: Id<'piece_types'>;
    color: 'white' | 'black';
  } | null>(null);
  const layoutRef = useRef<BoardLayout[]>([]);
  const occupiedSquaresRef = useRef<Set<string>>(new Set());

  // Queries and mutations
  const board = useQuery(api.boards.get, boardId ? { id: boardId } : 'skip');
  const pieces = useQuery(api.pieces.list);
  const createBoard = useMutation(api.boards.create);
  const updateBoard = useMutation(api.boards.update);
  const removeBoard = useMutation(api.boards.remove);
  const duplicateBoard = useMutation(api.boards.duplicate);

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

  // Load existing board data when entering edit mode
  useEffect(() => {
    if (isEditMode && board) {
      setName(board.name);
      setBoardSize(board.size);
      setLayout(board.layout);
    }
  }, [isEditMode, board]);

  // Convert layout to position format for BoardRenderer
  const position = React.useMemo(() => {
    const pos: Record<string, string> = {};
    layout.forEach(piece => {
      const colorPrefix = piece.color === 'white' ? 'w' : 'b';
      pos[piece.square] = `${colorPrefix}:${piece.piece_type_id}`;
    });
    return pos;
  }, [layout]);

  // Create square to piece type ID mapping
  const squareToPieceTypeId = React.useMemo(() => {
    const map = new Map<string, Id<'piece_types'>>();
    layout.forEach(piece => {
      map.set(piece.square, piece.piece_type_id);
    });
    return map;
  }, [layout]);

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

    // Check for exactly one king per color
    if (pieces) {
      for (const color of ['white', 'black'] as const) {
        const colorKings = layout.filter(piece => {
          const pieceType = pieces.find(p => p._id === piece.piece_type_id);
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
  }, [name, boardSize, layout, pieces]);

  // Handle square click - use functional state update to get current state
  const handleSquareClick = useCallback(
    (square: string) => {
      if (!isEditMode) return;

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
    },
    [isEditMode]
  );

  // Handle piece drag start
  const handlePieceDragStart = useCallback(
    (pieceTypeId: Id<'piece_types'>, color: 'white' | 'black') => {
      if (!isEditMode) return;
      const piece = { pieceTypeId, color };
      setDraggedPiece(piece);
      draggedPieceRef.current = piece;
    },
    [isEditMode]
  );

  const handleDelete = async () => {
    if (!boardId) return;

    if (
      window.confirm(
        'Are you sure you want to delete this board? This action cannot be undone.'
      )
    ) {
      try {
        await removeBoard({ id: boardId });
        onSave?.(); // This will close the editor and refresh the list
      } catch (error) {
        console.error('Failed to delete board:', error);
        alert('Failed to delete board. Please try again.');
      }
    }
  };

  const handleDuplicate = async () => {
    if (!boardId) return;

    try {
      await duplicateBoard({ id: boardId });
      alert('Board duplicated successfully!');
      onSave?.(); // This will close the editor and refresh the list
    } catch (error) {
      console.error('Failed to duplicate board:', error);
      alert('Failed to duplicate board. Please try again.');
    }
  };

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

      if (boardId) {
        await updateBoard({ id: boardId, ...boardData });
      } else {
        await createBoard(boardData);
      }

      onSave?.();
    } catch (error) {
      console.error('Error saving board:', error);
      alert('Failed to save board. Please try again.');
    }
  }, [
    name,
    boardSize,
    layout,
    boardId,
    createBoard,
    updateBoard,
    onSave,
    validateBoard,
  ]);

  // Get highlighted squares for visual feedback
  const highlightedSquares = React.useMemo(() => {
    const squares: string[] = [];
    // No hover highlighting for touch-only interface
    return squares;
  }, []);

  if (!isEditMode && !board) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-stone-600"></div>
      </div>
    );
  }

  const renderBoardPreview = () => {
    if (isEditMode) {
      return (
        <div className="w-full h-full">
          <BoardRenderer
            boardSize={boardSize}
            position={position}
            squareToPieceTypeId={squareToPieceTypeId}
            squareSize={48}
            highlightedSquares={highlightedSquares}
            onSquareClick={handleSquareClick}
            enableAnimations={false}
          />
        </div>
      );
    } else if (board) {
      // Convert board layout to position format for BoardRenderer
      const position: Record<string, string> = {};
      const squareToPieceTypeId = new Map<string, Id<'piece_types'>>();

      board.layout.forEach(piece => {
        const colorPrefix = piece.color === 'white' ? 'w' : 'b';
        position[piece.square] = `${colorPrefix}:${piece.piece_type_id}`;
        squareToPieceTypeId.set(piece.square, piece.piece_type_id);
      });

      return (
        <div className="w-full h-full">
          <BoardRenderer
            boardSize={board.size}
            position={position}
            squareToPieceTypeId={squareToPieceTypeId}
            squareSize={40}
          />
        </div>
      );
    }
    return null;
  };

  if (isEditMode) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              title="Back to boards library"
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
              {boardId ? 'Edit Board' : 'Create New Board'}
            </h2>
          </div>

          <div className="flex gap-3">
            {boardId && (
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
              {boardId ? 'Update Board' : 'Create Board'}
            </Button>
          </div>
        </div>

        {/* Validation Errors */}
        {validationErrors.length > 0 && (
          <Card className="border-destructive">
            <CardHeader>
              <CardTitle className="text-destructive">
                Please fix the following issues:
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-destructive space-y-1">
                {validationErrors.map((error, index) => (
                  <li key={index}>• {error}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Board Configuration */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle>Board Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="boardName">Board Name</Label>
                  <Input
                    id="boardName"
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter board name..."
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label>Board Size</Label>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <div>
                      <Label
                        htmlFor="rows"
                        className="text-xs text-muted-foreground"
                      >
                        Rows
                      </Label>
                      <Input
                        id="rows"
                        type="number"
                        min="4"
                        max="12"
                        value={boardSize.rows}
                        onChange={e =>
                          setBoardSize(prev => ({
                            ...prev,
                            rows: parseInt(e.target.value) || 8,
                          }))
                        }
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label
                        htmlFor="cols"
                        className="text-xs text-muted-foreground"
                      >
                        Columns
                      </Label>
                      <Input
                        id="cols"
                        type="number"
                        min="4"
                        max="12"
                        value={boardSize.cols}
                        onChange={e =>
                          setBoardSize(prev => ({
                            ...prev,
                            cols: parseInt(e.target.value) || 8,
                          }))
                        }
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Board Layout */}
            <Card>
              <CardHeader>
                <CardTitle>Board Layout</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex justify-center">
                  <div className="w-fit">{renderBoardPreview()}</div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Pieces Library */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Pieces Library</CardTitle>
              </CardHeader>
              <CardContent>
                {!pieces ? (
                  <div className="text-center py-8">
                    <div className="text-muted-foreground">
                      Loading pieces...
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium mb-2">White Pieces</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {pieces.map(piece => (
                          <div
                            key={piece._id}
                            className={`p-3 rounded-lg cursor-pointer transition-colors ${
                              draggedPiece?.pieceTypeId === piece._id &&
                              draggedPiece?.color === 'white'
                                ? 'bg-blue-200 ring-2 ring-blue-500'
                                : 'bg-muted'
                            }`}
                            onClick={() =>
                              handlePieceDragStart(piece._id, 'white')
                            }
                            title={`Click to place ${piece.name} on board`}
                          >
                            <div className="text-center">
                              <div className="mb-1 flex justify-center">
                                <PieceImage
                                  pieceTypeId={piece._id}
                                  color="white"
                                />
                              </div>
                              <div className="text-xs text-muted-foreground truncate">
                                {piece.name}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium mb-2">Black Pieces</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {pieces.map(piece => (
                          <div
                            key={`black-${piece._id}`}
                            className={`p-3 rounded-lg cursor-pointer transition-colors ${
                              draggedPiece?.pieceTypeId === piece._id &&
                              draggedPiece?.color === 'black'
                                ? 'bg-blue-200 ring-2 ring-blue-500'
                                : 'bg-muted'
                            }`}
                            onClick={() =>
                              handlePieceDragStart(piece._id, 'black')
                            }
                            title={`Click to place ${piece.name} on board`}
                          >
                            <div className="text-center">
                              <div className="mb-1 flex justify-center">
                                <PieceImage
                                  pieceTypeId={piece._id}
                                  color="black"
                                />
                              </div>
                              <div className="text-xs text-muted-foreground truncate">
                                {piece.name}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // View mode
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 rounded-lg transition-colors"
            title="Back to boards library"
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
          <h2 className="text-2xl font-semibold text-gray-800">
            {board?.name}
          </h2>
          <div className="flex items-center gap-2">
            <span className="bg-stone-100 text-stone-800 px-3 py-1 rounded-full text-sm font-medium">
              {board?.size.rows}×{board?.size.cols}
            </span>
          </div>
        </div>

        <div className="flex gap-3">
          {onPlay && boardId && (
            <button
              onClick={() => onPlay(boardId)}
              className="bg-green-600 text-white px-4 py-2 rounded-lg transition-colors font-medium"
            >
              Play
            </button>
          )}
          {boardId && (
            <button
              onClick={() => onEdit(boardId)}
              className="bg-stone-600 text-white px-4 py-2 rounded-lg transition-colors font-medium"
            >
              Edit Board
            </button>
          )}
        </div>
      </div>

      {/* Board Preview */}
      <div className="w-full h-full flex items-center justify-center">
        {renderBoardPreview()}
      </div>
    </div>
  );
};

export default BoardDetails;
