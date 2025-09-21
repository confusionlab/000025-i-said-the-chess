'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import PieceImage from './PieceImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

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
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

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

  // Get piece at square
  const getPieceAtSquare = useCallback(
    (square: string) => {
      return layout.find(piece => piece.square === square);
    },
    [layout]
  );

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

  // Handle square click
  const handleSquareClick = useCallback(
    (square: string) => {
      if (!draggedPiece) return;

      const existingPiece = getPieceAtSquare(square);

      if (existingPiece) {
        // Remove existing piece
        setLayout(prev => prev.filter(piece => piece.square !== square));
      } else {
        // Add new piece
        const newPiece: BoardLayout = {
          square,
          piece_type_id: draggedPiece.pieceTypeId,
          color: draggedPiece.color,
        };
        setLayout(prev => [...prev, newPiece]);
      }
    },
    [draggedPiece, getPieceAtSquare]
  );

  // Handle piece drag start
  const handlePieceDragStart = useCallback(
    (pieceTypeId: Id<'piece_types'>, color: 'white' | 'black') => {
      setDraggedPiece({ pieceTypeId, color });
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

  // Render board square
  const renderSquare = (square: string, row: number, col: number) => {
    const piece = getPieceAtSquare(square);
    const isLight = (row + col) % 2 === 0;
    const isHovered = draggedPiece !== null;

    return (
      <div
        key={square}
        className={`
          w-12 h-12 border border-gray-300 dark:border-gray-600 flex items-center justify-center cursor-pointer transition-colors
          ${isLight ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-amber-200 dark:bg-amber-800/30'}
          ${isHovered ? 'hover:bg-blue-200 dark:hover:bg-blue-800/50' : ''}
          ${piece ? 'ring-2 ring-blue-500' : ''}
        `}
        onClick={() => handleSquareClick(square)}
        title={square}
      >
        {piece && (
          <PieceImage
            pieceTypeId={piece.piece_type_id}
            color={piece.color}
            size="medium"
            className="flex items-center justify-center"
          />
        )}
      </div>
    );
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
                <div
                  className="grid gap-0 border-2 border-gray-400 dark:border-gray-500"
                  style={{
                    gridTemplateColumns: `repeat(${boardSize.cols}, 48px)`,
                    gridTemplateRows: `repeat(${boardSize.rows}, 48px)`,
                  }}
                >
                  {Array.from({ length: boardSize.rows }, (_, row) =>
                    Array.from({ length: boardSize.cols }, (_, col) => {
                      const square = `${String.fromCharCode(97 + col)}${boardSize.rows - row}`;
                      return renderSquare(square, row, col);
                    })
                  )}
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-4 text-center">
                Click squares to place pieces. Click again to remove pieces.
              </p>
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
                          className="p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors"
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
                          className="p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors"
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
