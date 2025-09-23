'use client';

import React from 'react';
import { Id } from '@/convex/_generated/dataModel';
import BoardRenderer from '../BoardRenderer';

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

interface BoardRendererDisplayProps {
  boardSize: BoardSize;
  layout: BoardLayout[];
  isEditing?: boolean;
  squareSize?: number;
  highlightedSquares?: string[];
  onSquareClick?: (square: string) => void;
  enableAnimations?: boolean;
  className?: string;
}

const BoardRendererDisplay: React.FC<BoardRendererDisplayProps> = ({
  boardSize,
  layout,
  isEditing = false,
  squareSize = 80,
  highlightedSquares = [],
  onSquareClick,
  enableAnimations = true,
  className = '',
}) => {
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

  return (
    <div className={`flex justify-center ${className}`}>
      <div className="w-fit">
        <BoardRenderer
          boardSize={boardSize}
          position={position}
          squareToPieceTypeId={squareToPieceTypeId}
          squareSize={squareSize}
          highlightedSquares={highlightedSquares}
          onSquareClick={onSquareClick}
          enableAnimations={enableAnimations}
        />
      </div>
    </div>
  );
};

export default BoardRendererDisplay;
