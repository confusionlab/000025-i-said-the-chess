'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback, useRef, useEffect } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import BoardRenderer from './BoardRenderer';
import PieceImage from './PieceImage';
import { NavHeader } from './NavHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface BoardDetailsProps {
  boardId: Id<'boards'> | null;
  onClose: () => void;
  onPlay?: (boardId: Id<'boards'>) => void;
  onSave?: () => void;
  isEditMode?: boolean;
}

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

const BoardDetails: React.FC<BoardDetailsProps> = ({
  boardId,
  onClose,
  onPlay,
  onSave,
  isEditMode = false,
}) => {
  // Edit mode state
  const [isEditModeState, setIsEditModeState] = useState(isEditMode);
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

  // Queries and mutations
  const board = useQuery(api.boards.get, boardId ? { id: boardId } : 'skip');
  const pieces = useQuery(api.pieces.list);
  const createBoard = useMutation(api.boards.create);
  const updateBoard = useMutation(api.boards.update);
  const duplicateBoard = useMutation(api.boards.duplicate);
  const deleteBoard = useMutation(api.boards.remove);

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
    if (isEditModeState && board) {
      setName(board.name);
      setBoardSize(board.size);
      setLayout(board.layout);
    }
  }, [isEditModeState, board]);

  // Convert layout to position format for BoardRenderer
  const position = React.useMemo(() => {
    const pos: Record<string, string> = {};
    layout.forEach(piece => {
      const colorPrefix =
        piece.color === 'white' ? 'w' : piece.color === 'black' ? 'b' : 'n';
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

    // Board must have at least one piece
    if (layout.length === 0) {
      errors.push('Board must have at least one piece');
    }

    // Check for exactly one king per color (only for white and black pieces)
    if (pieces && layout.length > 0) {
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
      if (!isEditModeState) return;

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
    [isEditModeState]
  );

  // Handle piece drag start
  const handlePieceDragStart = useCallback(
    (pieceTypeId: Id<'piece_types'>, color: 'white' | 'black' | 'neutral') => {
      if (!isEditModeState) return;
      const piece = { pieceTypeId, color };
      setDraggedPiece(piece);
      draggedPieceRef.current = piece;
    },
    [isEditModeState]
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

      if (boardId) {
        await updateBoard({ id: boardId, ...boardData });
      } else {
        await createBoard(boardData);
      }

      setIsEditModeState(false);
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

  // Handle duplicate
  const handleDuplicate = useCallback(async () => {
    if (!boardId) return;

    try {
      await duplicateBoard({ id: boardId });
      alert('Board duplicated successfully!');
      onSave?.(); // Refresh the library
    } catch (error) {
      console.error('Error duplicating board:', error);
      alert('Failed to duplicate board. Please try again.');
    }
  }, [boardId, duplicateBoard, onSave]);

  // Handle delete
  const handleDelete = useCallback(async () => {
    if (!boardId) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${board?.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await deleteBoard({ id: boardId });
      alert('Board deleted successfully!');
      onClose(); // Close the details view
    } catch (error) {
      console.error('Error deleting board:', error);
      alert('Failed to delete board. Please try again.');
    }
  }, [boardId, board?.name, deleteBoard, onClose]);

  // Get highlighted squares for visual feedback
  const highlightedSquares = React.useMemo(() => {
    const squares: string[] = [];
    // No hover highlighting for touch-only interface
    return squares;
  }, []);

  if (!isEditModeState && !board) {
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
          isEditModeState ? (
            <Button
              onClick={() => (boardId ? setIsEditModeState(false) : onClose())}
              variant="link"
            >
              Cancel
            </Button>
          ) : (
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
          )
        }
        rightButton={
          isEditModeState ? (
            <Button onClick={handleSave} variant="link">
              Save Changes
            </Button>
          ) : (
            <div className="flex items-center gap-3">
              {onPlay && boardId && (
                <Button
                  onClick={() => onPlay(boardId)}
                  variant="link"
                  className="text-green-600 hover:text-green-700"
                >
                  Play
                </Button>
              )}
              {boardId && (
                <>
                  <Button
                    onClick={handleDuplicate}
                    variant="link"
                    className="text-blue-600 hover:text-blue-700"
                    title="Duplicate board"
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
                    title="Delete board"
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
              <Button onClick={() => setIsEditModeState(true)} variant="link">
                Edit Board
              </Button>
            </div>
          )
        }
      />

      {/* Title */}
      <div className="flex flex-col items-center justify-center gap-8 pt-16">
        {isEditModeState ? (
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Board Name"
            className="text-7xl font-bold text-center border-2 border-dashed border-gray-300 bg-transparent hover:border-gray-400 focus:border-blue-500 focus:outline-none px-4 py-2 rounded-lg w-full max-w-md"
            autoFocus
          />
        ) : (
          <h1 className="text-7xl font-bold">{board?.name || 'New Board'}</h1>
        )}

        {/* Board Size Display */}
        {!isEditModeState && board && (
          <div className="flex items-center gap-2">
            <span className="bg-stone-100 text-stone-800 px-3 py-1 rounded-full text-sm font-medium">
              {board.size.rows}×{board.size.cols}
            </span>
          </div>
        )}
      </div>

      {/* Board Preview - Full Screen */}
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        {isEditModeState ? (
          <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Side - Board Configuration and Renderer */}
            <div className="flex flex-col items-center gap-6">
              {/* Board Configuration */}
              <Card className="w-full">
                <CardHeader>
                  <CardTitle>Board Configuration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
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

                  {/* Validation Errors */}
                  {validationErrors.length > 0 && (
                    <div className="border border-destructive rounded-lg p-4 bg-red-50">
                      <h4 className="text-destructive font-medium mb-2">
                        Please fix the following issues:
                      </h4>
                      <ul className="text-sm text-destructive space-y-1">
                        {validationErrors.map((error, index) => (
                          <li key={index}>• {error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Board Renderer */}
              <Card className="w-full">
                <CardHeader>
                  <CardTitle>Board Layout</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-center">
                    <div className="w-fit">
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
                  </div>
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
                  {!pieces ? (
                    <div className="text-center py-8">
                      <div className="text-muted-foreground">
                        Loading pieces...
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-sm font-medium mb-3">
                          White Pieces
                        </h4>
                        <div className="grid grid-cols-3 gap-2">
                          {pieces
                            .filter(piece => !piece.is_object_piece)
                            .map(piece => (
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
                        <h4 className="text-sm font-medium mb-3">
                          Black Pieces
                        </h4>
                        <div className="grid grid-cols-3 gap-2">
                          {pieces
                            .filter(piece => !piece.is_object_piece)
                            .map(piece => (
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

                      {/* Neutral/Object Pieces */}
                      {pieces.some(piece => piece.is_object_piece) && (
                        <div>
                          <h4 className="text-sm font-medium mb-3">
                            Neutral Pieces
                          </h4>
                          <div className="grid grid-cols-3 gap-2">
                            {pieces
                              .filter(piece => piece.is_object_piece)
                              .map(piece => (
                                <div
                                  key={`neutral-${piece._id}`}
                                  className={`p-3 rounded-lg cursor-pointer transition-colors ${
                                    draggedPiece?.pieceTypeId === piece._id &&
                                    draggedPiece?.color === 'neutral'
                                      ? 'bg-blue-200 ring-2 ring-blue-500'
                                      : 'bg-muted'
                                  }`}
                                  onClick={() =>
                                    handlePieceDragStart(piece._id, 'neutral')
                                  }
                                  title={`Click to place ${piece.name} on board`}
                                >
                                  <div className="text-center">
                                    <div className="mb-1 flex justify-center">
                                      <PieceImage
                                        pieceTypeId={piece._id}
                                        color="neutral"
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
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          // View Mode - Just the board
          <div className="w-full flex justify-center">
            <div className="w-fit">
              {board && (
                <BoardRenderer
                  boardSize={board.size}
                  position={(() => {
                    const position: Record<string, string> = {};
                    const squareToPieceTypeId = new Map<
                      string,
                      Id<'piece_types'>
                    >();

                    board.layout.forEach(piece => {
                      const colorPrefix =
                        piece.color === 'white'
                          ? 'w'
                          : piece.color === 'black'
                            ? 'b'
                            : 'n';
                      position[piece.square] =
                        `${colorPrefix}:${piece.piece_type_id}`;
                      squareToPieceTypeId.set(
                        piece.square,
                        piece.piece_type_id
                      );
                    });

                    return position;
                  })()}
                  squareToPieceTypeId={(() => {
                    const squareToPieceTypeId = new Map<
                      string,
                      Id<'piece_types'>
                    >();
                    board.layout.forEach(piece => {
                      squareToPieceTypeId.set(
                        piece.square,
                        piece.piece_type_id
                      );
                    });
                    return squareToPieceTypeId;
                  })()}
                  squareSize={80}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BoardDetails;
