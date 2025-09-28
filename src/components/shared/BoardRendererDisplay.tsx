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
  frameScale?: number;
  highlightedSquares?: string[];
  legalMoves?: string[];
  selectedSquare?: string | null;
  onSquareClick?: (square: string) => void;
  enableAnimations?: boolean;
  className?: string;
  highlightColor?: string;
  legalMoveColor?: string;
  selectionColor?: string;
  pieceMetadata?: Map<string, { carriedObjects?: string[] }>;
  squareToIsKing?: Map<string, boolean>;
}

const BoardRendererDisplay: React.FC<BoardRendererDisplayProps> = ({
  boardSize,
  layout,
  squareSize: propSquareSize,
  frameScale = 0.2,
  highlightedSquares = [],
  legalMoves = [],
  selectedSquare = null,
  onSquareClick,
  enableAnimations = true,
  className = '',
  highlightColor = '#ffff00',
  legalMoveColor = '#00ff00',
  selectionColor = '#ff0000',
  pieceMetadata,
  squareToIsKing,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dynamicSquareSize, setDynamicSquareSize] = useState(80);

  // Calculate optimal square size based on container dimensions
  useEffect(() => {
    const calculateSquareSize = () => {
      if (!containerRef.current) return;
      if (boardSize.cols <= 0 || boardSize.rows <= 0) return;

      const container = containerRef.current;
      const containerWidth = container.clientWidth;
      const containerHeight = container.clientHeight;

      const frameThicknessMultiplier = frameScale * 2;
      const widthSquares = boardSize.cols + frameThicknessMultiplier;
      const heightSquares = boardSize.rows + frameThicknessMultiplier;

      // Calculate maximum square size that fits in both dimensions
      const maxWidthSquareSize = Math.floor(containerWidth / widthSquares);
      const maxHeightSquareSize = Math.floor(containerHeight / heightSquares);

      // Use the smaller dimension to ensure the board fits completely
      const optimalSquareSize = Math.min(
        maxWidthSquareSize,
        maxHeightSquareSize
      );

      // Ensure reasonable bounds and maximum of 200px
      const constrainedSquareSize = Math.max(
        1,
        Math.min(200, optimalSquareSize)
      );

      setDynamicSquareSize(constrainedSquareSize);
    };

    calculateSquareSize();

    // Recalculate on window resize
    const handleResize = () => calculateSquareSize();
    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, [boardSize, frameScale]);

  // Use dynamic square size if no explicit squareSize prop is provided
  const finalSquareSize =
    propSquareSize !== undefined ? propSquareSize : dynamicSquareSize;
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
          frameScale={frameScale}
          highlightedSquares={highlightedSquares}
          legalMoves={legalMoves}
          selectedSquare={selectedSquare}
          onSquareClick={onSquareClick}
          enableAnimations={enableAnimations}
          highlightColor={highlightColor}
          legalMoveColor={legalMoveColor}
          selectionColor={selectionColor}
          pieceMetadata={pieceMetadata}
          squareToIsKing={squareToIsKing}
        />
      </div>
    </div>
  );
};

export default BoardRendererDisplay;
