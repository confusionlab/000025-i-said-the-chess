'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback, useRef } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import PieceImage from './PieceImage';
import BoardRenderer from './BoardRenderer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface BoardBuilderProps {
  boardId?: Id<'boards'> | null;
  onClose: () => void;
  onSave: () => void;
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

const BoardBuilder: React.FC<BoardBuilderProps> = ({
  boardId,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [boardSize, setBoardSize] = useState<BoardSize>({ rows: 8, cols: 8 });
  const [layout, setLayout] = useState<BoardLayout[]>([]);
  const [draggedPiece, setDraggedPiece] = useState<{
    pieceTypeId: Id<'piece_types'>;
    color: 'white' | 'black';
  } | null>(null);
  const [hoveredSquare, setHoveredSquare] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Use ref to maintain dragged piece state across re-renders
  const draggedPieceRef = useRef<{
    pieceTypeId: Id<'piece_types'>;
    color: 'white' | 'black';
  } | null>(null);

  const existingBoard = useQuery(
    api.boards.get,
    boardId ? { id: boardId } : 'skip'
  );
  const pieces = useQuery(api.pieces.list);
  const createBoard = useMutation(api.boards.create);
  const updateBoard = useMutation(api.boards.update);

  // Load existing board data
  React.useEffect(() => {
    if (existingBoard) {
      setName(existingBoard.name);
      setBoardSize(existingBoard.size);
      setLayout(existingBoard.layout);
    }
  }, [existingBoard]);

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

  // Handle square click - use ref to avoid re-render issues
  const handleSquareClick = useCallback(
    (square: string) => {
      const currentDraggedPiece = draggedPieceRef.current;
      console.log(
        'Square clicked:',
        square,
        'Dragged piece:',
        currentDraggedPiece
      );

      if (!currentDraggedPiece) {
        console.log('No piece selected, ignoring click');
        return;
      }

      const existingPiece = layout.find(piece => piece.square === square);

      if (existingPiece) {
        // Remove existing piece
        console.log('Removing piece from', square);
        setLayout(prev => prev.filter(piece => piece.square !== square));
      } else {
        // Add new piece
        console.log('Adding piece to', square);
        const newPiece: BoardLayout = {
          square,
          piece_type_id: currentDraggedPiece.pieceTypeId,
          color: currentDraggedPiece.color,
        };
        setLayout(prev => [...prev, newPiece]);
      }
    },
    [layout]
  );

  // Handle square hover
  const handleSquareHover = useCallback((square: string | null) => {
    setHoveredSquare(square);
  }, []);

  // Handle piece drag start
  const handlePieceDragStart = useCallback(
    (pieceTypeId: Id<'piece_types'>, color: 'white' | 'black') => {
      console.log('Piece selected:', pieceTypeId, color);
      const piece = { pieceTypeId, color };
      setDraggedPiece(piece);
      draggedPieceRef.current = piece;
    },
    []
  );

  // Clear selected piece
  const clearSelectedPiece = useCallback(() => {
    console.log('Clearing selected piece');
    setDraggedPiece(null);
    draggedPieceRef.current = null;
    setHoveredSquare(null);
  }, []);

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

      onSave();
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
    if (hoveredSquare && draggedPieceRef.current) {
      squares.push(hoveredSquare);
    }
    return squares;
  }, [hoveredSquare]);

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
                <div className="w-fit">
                  <BoardRenderer
                    boardSize={boardSize}
                    position={position}
                    squareToPieceTypeId={squareToPieceTypeId}
                    squareSize={48}
                    highlightedSquares={highlightedSquares}
                    onSquareClick={square => {
                      console.log('BoardRenderer received click:', square);
                      handleSquareClick(square);
                    }}
                    onSquareHover={handleSquareHover}
                    enableAnimations={true}
                  />
                </div>
              </div>
              <div className="mt-4 text-center">
                <p className="text-sm text-muted-foreground mb-2">
                  {draggedPiece
                    ? `Click squares to place ${draggedPiece.color} ${pieces?.find(p => p._id === draggedPiece.pieceTypeId)?.name || 'piece'}. Click again to remove pieces.`
                    : 'Select a piece from the library below to start placing pieces on the board.'}
                </p>
                <p className="text-xs text-gray-500 mb-2">
                  Debug:{' '}
                  {draggedPiece
                    ? `Selected: ${draggedPiece.color} piece`
                    : 'No piece selected'}{' '}
                  | Hover: {hoveredSquare || 'none'}
                </p>
                {draggedPiece && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearSelectedPiece}
                    className="text-xs"
                  >
                    Clear Selection
                  </Button>
                )}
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
                  <div className="text-muted-foreground">Loading pieces...</div>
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
                              ? 'bg-blue-200 dark:bg-blue-800 ring-2 ring-blue-500'
                              : 'bg-muted hover:bg-muted/80'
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
                                size="medium"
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
                              ? 'bg-blue-200 dark:bg-blue-800 ring-2 ring-blue-500'
                              : 'bg-muted hover:bg-muted/80'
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
                                size="medium"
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

          {/* Board Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Board Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Size:</span>
                  <span className="text-sm font-medium">
                    {boardSize.rows} × {boardSize.cols}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">
                    Total Pieces:
                  </span>
                  <span className="text-sm font-medium">{layout.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">
                    White Pieces:
                  </span>
                  <span className="text-sm font-medium">
                    {layout.filter(p => p.color === 'white').length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">
                    Black Pieces:
                  </span>
                  <span className="text-sm font-medium">
                    {layout.filter(p => p.color === 'black').length}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default BoardBuilder;
