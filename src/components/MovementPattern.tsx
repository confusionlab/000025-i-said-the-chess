'use client';

import React from 'react';

// Direction constants for infinite rays
// [up, down, left, right, up-left, up-right, down-left, down-right]
const DIRECTION_NAMES = [
  'Up',
  'Down',
  'Left',
  'Right',
  'Up-Left',
  'Up-Right',
  'Down-Left',
  'Down-Right',
];

// Map of direction indices to 7x7 grid positions for infinite rays
// Each direction maps to a specific position on the outer layer
const RAY_POSITIONS = [
  { row: 0, col: 3 }, // Up
  { row: 6, col: 3 }, // Down
  { row: 3, col: 0 }, // Left
  { row: 3, col: 6 }, // Right
  { row: 0, col: 0 }, // Up-Left
  { row: 0, col: 6 }, // Up-Right
  { row: 6, col: 0 }, // Down-Left
  { row: 6, col: 6 }, // Down-Right
];

export interface MovementPatternData {
  pattern: number[][]; // 5x5 inner pattern
  infiniteRays: boolean[]; // 8-element array for ray directions
  canJump: boolean;
}

interface MovementPatternProps {
  data: MovementPatternData;
  onChange: (data: MovementPatternData) => void;
  title?: string;
  disabled?: boolean;
}

const MovementPattern: React.FC<MovementPatternProps> = ({
  data,
  onChange,
  title = "Movement Pattern",
  disabled = false,
}) => {
  // Create 7x7 grid representation
  const create7x7Grid = () => {
    const grid = Array(7).fill(null).map(() => Array(7).fill(0));
    
    // Fill inner 5x5 with pattern data (offset by 1 to center it)
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        grid[row + 1][col + 1] = data.pattern[row][col];
      }
    }
    
    // Fill outer ray positions
    data.infiniteRays.forEach((isRay, directionIndex) => {
      if (isRay) {
        const pos = RAY_POSITIONS[directionIndex];
        grid[pos.row][pos.col] = 2; // Use 2 to distinguish rays from normal movement
      }
    });
    
    return grid;
  };

  const grid = create7x7Grid();

  const handleCellClick = (row: number, col: number) => {
    if (disabled) return;

    // Check if this is an inner 5x5 cell (normal movement)
    if (row >= 1 && row <= 5 && col >= 1 && col <= 5) {
      const patternRow = row - 1;
      const patternCol = col - 1;
      const newPattern = data.pattern.map((patternRowData, r) =>
        patternRowData.map((cell, c) =>
          r === patternRow && c === patternCol ? (cell === 1 ? 0 : 1) : cell
        )
      );
      
      onChange({
        ...data,
        pattern: newPattern,
      });
    }
    // Check if this is a ray position
    else {
      const rayIndex = RAY_POSITIONS.findIndex(
        pos => pos.row === row && pos.col === col
      );
      
      if (rayIndex !== -1) {
        const newInfiniteRays = [...data.infiniteRays];
        newInfiniteRays[rayIndex] = !newInfiniteRays[rayIndex];
        
        onChange({
          ...data,
          infiniteRays: newInfiniteRays,
        });
      }
    }
  };

  const getCellClass = (row: number, col: number, cellValue: number) => {
    const baseClass = "w-6 h-6 border border-gray-300 cursor-pointer transition-colors";
    
    // Inner 5x5 cells (normal movement)
    if (row >= 1 && row <= 5 && col >= 1 && col <= 5) {
      return `${baseClass} rounded-sm ${
        cellValue === 1 
          ? 'bg-stone-500 hover:bg-stone-600' 
          : 'bg-white hover:bg-gray-100'
      }`;
    }
    
    // Ray positions
    const rayIndex = RAY_POSITIONS.findIndex(
      pos => pos.row === row && pos.col === col
    );
    
    if (rayIndex !== -1) {
      return `${baseClass} rounded-full ${
        cellValue === 2 
          ? 'bg-blue-500 hover:bg-blue-600' 
          : 'bg-white hover:bg-gray-100'
      }`;
    }
    
    // Empty outer cells
    return `${baseClass} rounded-sm bg-gray-100`;
  };

  const getCellTitle = (row: number, col: number, cellValue: number) => {
    // Inner 5x5 cells
    if (row >= 1 && row <= 5 && col >= 1 && col <= 5) {
      return cellValue === 1 ? 'Can move here' : 'Cannot move here';
    }
    
    // Ray positions
    const rayIndex = RAY_POSITIONS.findIndex(
      pos => pos.row === row && pos.col === col
    );
    
    if (rayIndex !== -1) {
      const directionName = DIRECTION_NAMES[rayIndex];
      return cellValue === 2 
        ? `Infinite ray: ${directionName}` 
        : `Click to add infinite ray: ${directionName}`;
    }
    
    return '';
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <h3 className="text-sm font-medium text-gray-700">{title}</h3>
      
      {/* 7x7 Grid */}
      <div className="grid grid-cols-7 gap-1 bg-gray-100 p-3 rounded-lg">
        {grid.map((row, rowIndex) =>
          row.map((cell, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={getCellClass(rowIndex, colIndex, cell)}
              title={getCellTitle(rowIndex, colIndex, cell)}
              onClick={() => handleCellClick(rowIndex, colIndex)}
            />
          ))
        )}
      </div>
      
      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-gray-600">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 bg-stone-500 rounded-sm"></div>
          <span>Normal Move</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
          <span>Infinite Ray</span>
        </div>
      </div>
      
      {/* Can Jump Option */}
      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="can-jump"
          checked={data.canJump}
          onChange={(e) => onChange({ ...data, canJump: e.target.checked })}
          disabled={disabled}
          className="w-4 h-4 text-stone-600 bg-gray-100 border-gray-300 rounded focus:ring-stone-500 focus:ring-2"
        />
        <label htmlFor="can-jump" className="text-xs text-gray-600">
          Can Jump Over Pieces
        </label>
      </div>
    </div>
  );
};

export default MovementPattern;
