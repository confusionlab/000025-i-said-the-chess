'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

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
  const [promotionRules, setPromotionRules] = useState<
    Record<string, string[]>
  >({});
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
      setPromotionRules(existingBoard.promotion_rules || {});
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
        promotion_rules: promotionRules,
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
    promotionRules,
    boardId,
    createBoard,
    updateBoard,
    onSave,
    validateBoard,
  ]);

  // Get piece symbol
  const getPieceSymbol = useCallback(
    (pieceTypeId: Id<'piece_types'>, color: 'white' | 'black') => {
      if (!pieces) return '?';

      const pieceType = pieces.find(p => p._id === pieceTypeId);
      if (!pieceType) return '?';

      // Use piece symbols from the piece definition or fallback to chess symbols
      const symbols: Record<string, { white: string; black: string }> = {
        King: { white: '♔', black: '♚' },
        Queen: { white: '♕', black: '♛' },
        Rook: { white: '♖', black: '♜' },
        Bishop: { white: '♗', black: '♝' },
        Knight: { white: '♘', black: '♞' },
        Pawn: { white: '♙', black: '♟' },
      };

      return (
        symbols[pieceType.name]?.[color] || (color === 'white' ? '♔' : '♚')
      );
    },
    [pieces]
  );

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
          <span
            className="text-2xl"
            title={`${piece.color} ${pieces?.find(p => p._id === piece.piece_type_id)?.name || 'piece'}`}
          >
            {getPieceSymbol(piece.piece_type_id, piece.color)}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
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
          <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200">
            {boardId ? 'Edit Board' : 'Create New Board'}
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
            {boardId ? 'Update Board' : 'Create Board'}
          </button>
        </div>
      </div>

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <h3 className="font-medium text-red-900 dark:text-red-100 mb-2">
            Please fix the following issues:
          </h3>
          <ul className="text-sm text-red-700 dark:text-red-300 space-y-1">
            {validationErrors.map((error, index) => (
              <li key={index}>• {error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Panel - Board Configuration */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
              Board Information
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Board Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  placeholder="Enter board name..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Board Size
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                      Rows
                    </label>
                    <input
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
                      className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                      Columns
                    </label>
                    <input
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
                      className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Board Layout */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
              Board Layout
            </h3>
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
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-4 text-center">
              Click squares to place pieces. Click again to remove pieces.
            </p>
          </div>
        </div>

        {/* Right Panel - Pieces Library */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
              Pieces Library
            </h3>
            {!pieces ? (
              <div className="text-center py-8">
                <div className="text-gray-500">Loading pieces...</div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    White Pieces
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {pieces.map(piece => (
                      <div
                        key={piece._id}
                        className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                        onClick={() => handlePieceDragStart(piece._id, 'white')}
                        title={`Click to place ${piece.name} on board`}
                      >
                        <div className="text-center">
                          <div className="text-2xl mb-1">
                            {getPieceSymbol(piece._id, 'white')}
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-400 truncate">
                            {piece.name}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Black Pieces
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {pieces.map(piece => (
                      <div
                        key={`black-${piece._id}`}
                        className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                        onClick={() => handlePieceDragStart(piece._id, 'black')}
                        title={`Click to place ${piece.name} on board`}
                      >
                        <div className="text-center">
                          <div className="text-2xl mb-1">
                            {getPieceSymbol(piece._id, 'black')}
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-400 truncate">
                            {piece.name}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Promotion Rules */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
              Promotion Rules
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Define which pieces each piece type can promote to.
            </p>

            {pieces && (
              <div className="space-y-4">
                {pieces.map(piece => {
                  const currentRules = promotionRules[piece._id] || [];

                  return (
                    <div
                      key={piece._id}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                    >
                      <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">
                        {piece.name} can promote to:
                      </h4>
                      <div className="grid grid-cols-2 gap-2">
                        {pieces.map(targetPiece => (
                          <label
                            key={targetPiece._id}
                            className="flex items-center space-x-2"
                          >
                            <input
                              type="checkbox"
                              checked={currentRules.includes(targetPiece._id)}
                              onChange={e => {
                                const newRules = e.target.checked
                                  ? [...currentRules, targetPiece._id]
                                  : currentRules.filter(
                                      id => id !== targetPiece._id
                                    );

                                setPromotionRules(prev => ({
                                  ...prev,
                                  [piece._id]: newRules,
                                }));
                              }}
                              className="rounded"
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">
                              {targetPiece.name}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Board Stats */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
              Board Statistics
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Size:
                </span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {boardSize.rows} × {boardSize.cols}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Total Pieces:
                </span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {layout.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  White Pieces:
                </span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {layout.filter(p => p.color === 'white').length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Black Pieces:
                </span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {layout.filter(p => p.color === 'black').length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BoardBuilder;
