'use client';

import React, { useState } from 'react';
import BoardRendererDisplay from '@/components/shared/BoardRendererDisplay';
import { Id } from '@/convex/_generated/dataModel';

// Mock piece type IDs for demo
const mockPieceTypeIds = {
  pawn: 'piece_type_1' as Id<'piece_types'>,
  rook: 'piece_type_2' as Id<'piece_types'>,
  knight: 'piece_type_3' as Id<'piece_types'>,
  bishop: 'piece_type_4' as Id<'piece_types'>,
  queen: 'piece_type_5' as Id<'piece_types'>,
  king: 'piece_type_6' as Id<'piece_types'>,
};

export default function TestPage() {
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [highlightedSquares, setHighlightedSquares] = useState<string[]>([]);

  // Empty board layout - no pieces
  const boardLayout: any[] = [];

  const boardSize = { rows: 8, cols: 8 };

  const handleSquareClick = (square: string) => {
    if (selectedSquare === square) {
      setSelectedSquare(null);
      setHighlightedSquares([]);
    } else {
      setSelectedSquare(square);
      // Simple demo: highlight the clicked square and a few random squares
      const randomSquares = ['c3', 'd4', 'e5', 'f6'].filter(s => s !== square);
      setHighlightedSquares([square, ...randomSquares.slice(0, 2)]);
    }
  };

  return (
    <div className="flex h-screen w-screen items-center justify-center">
      <div className="h-[200px] w-[200px] bg-gray-100 p-8">
        <BoardRendererDisplay
          boardSize={boardSize}
          layout={boardLayout}
          selectedSquare={selectedSquare}
          highlightedSquares={highlightedSquares}
          onSquareClick={handleSquareClick}
          enableAnimations={true}
          className="rounded-lg border-2 border-gray-300"
        />
      </div>
    </div>
  );
}
