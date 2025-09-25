'use client';

import React, { useRef, useEffect, useState } from 'react';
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
  squareSize: propSquareSize = 80,
  highlightedSquares = [],
  onSquareClick,
  enableAnimations = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dynamicSquareSize, setDynamicSquareSize] = useState(propSquareSize);

  // Calculate optimal square size based on container dimensions
  useEffect(() => {
    const calculateSquareSize = () => {
      if (!containerRef.current) return;

      const container = containerRef.current;
      const containerWidth = container.clientWidth;
      const containerHeight = container.clientHeight;

      // Add some padding to ensure the board doesn't touch the edges
      const padding = 20;
      const availableWidth = containerWidth - padding;
      const availableHeight = containerHeight - padding;

      // Calculate maximum square size that fits in both dimensions
      const maxWidthSquareSize = Math.floor(availableWidth / boardSize.cols);
      const maxHeightSquareSize = Math.floor(availableHeight / boardSize.rows);

      // Use the smaller dimension to ensure the board fits completely
      const optimalSquareSize = Math.min(
        maxWidthSquareSize,
        maxHeightSquareSize
      );

      // Ensure minimum size of 40px and maximum of 200px
      const constrainedSquareSize = Math.max(
        40,
        Math.min(200, optimalSquareSize)
      );

      setDynamicSquareSize(constrainedSquareSize);
    };

    calculateSquareSize();

    // Recalculate on window resize
    const handleResize = () => calculateSquareSize();
    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, [boardSize, containerRef]);

  // Use dynamic square size if no explicit squareSize prop is provided
  const finalSquareSize =
    propSquareSize !== 80 ? propSquareSize : dynamicSquareSize;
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
    <div className={`flex h-full w-full justify-center ${className}`}>
      <div
        ref={containerRef}
        className="flex h-full w-full items-center justify-center"
      >
        <BoardRenderer
          boardSize={boardSize}
          position={position}
          squareToPieceTypeId={squareToPieceTypeId}
          squareSize={finalSquareSize}
          highlightedSquares={highlightedSquares}
          onSquareClick={onSquareClick}
          enableAnimations={enableAnimations}
        />
      </div>
    </div>
  );
};

export default BoardRendererDisplay;
