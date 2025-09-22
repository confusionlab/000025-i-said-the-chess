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
  uniqueId?: string;
}

const MovementPattern: React.FC<MovementPatternProps> = ({
  data,
  onChange,
  title = 'Movement Pattern',
  disabled = false,
  uniqueId = 'movement-pattern',
}) => {
  // Helper function to get ray direction from ray index
  const getRayDirection = (rayIndex: number): { dx: number; dy: number } => {
    const directions = [
      { dx: 0, dy: -1 }, // Up
      { dx: 0, dy: 1 }, // Down
      { dx: -1, dy: 0 }, // Left
      { dx: 1, dy: 0 }, // Right
      { dx: -1, dy: -1 }, // Up-Left
      { dx: 1, dy: -1 }, // Up-Right
      { dx: -1, dy: 1 }, // Down-Left
      { dx: 1, dy: 1 }, // Down-Right
    ];
    return directions[rayIndex] || { dx: 0, dy: 0 };
  };

  // Helper function to check if a square is in a specific ray direction
  const isSquareInRayDirection = (
    row: number,
    col: number,
    direction?: { dx: number; dy: number }
  ): boolean | { rayIndex: number; direction: { dx: number; dy: number } } => {
    const centerRow = 3;
    const centerCol = 3;

    if (direction) {
      // Check if square is in the specific direction
      const relativeRow = row - centerRow;
      const relativeCol = col - centerCol;

      if (direction.dx === 0 && direction.dy === -1)
        return relativeRow < 0 && relativeCol === 0; // Up
      if (direction.dx === 0 && direction.dy === 1)
        return relativeRow > 0 && relativeCol === 0; // Down
      if (direction.dx === -1 && direction.dy === 0)
        return relativeRow === 0 && relativeCol < 0; // Left
      if (direction.dx === 1 && direction.dy === 0)
        return relativeRow === 0 && relativeCol > 0; // Right
      if (direction.dx === -1 && direction.dy === -1)
        return (
          relativeRow < 0 && relativeCol < 0 && relativeRow === relativeCol
        ); // Up-Left
      if (direction.dx === 1 && direction.dy === -1)
        return (
          relativeRow < 0 && relativeCol > 0 && relativeRow === -relativeCol
        ); // Up-Right
      if (direction.dx === -1 && direction.dy === 1)
        return (
          relativeRow > 0 && relativeCol < 0 && relativeRow === -relativeCol
        ); // Down-Left
      if (direction.dx === 1 && direction.dy === 1)
        return (
          relativeRow > 0 && relativeCol > 0 && relativeRow === relativeCol
        ); // Down-Right
    } else {
      // Check if square is in any ray direction that's enabled
      for (let rayIndex = 0; rayIndex < data.infiniteRays.length; rayIndex++) {
        if (data.infiniteRays[rayIndex]) {
          const dir = getRayDirection(rayIndex);
          if (isSquareInRayDirection(row, col, dir)) {
            return { rayIndex, direction: dir };
          }
        }
      }
    }

    return false;
  };

  // Create 7x7 grid representation
  const create7x7Grid = () => {
    const grid = Array(7)
      .fill(null)
      .map(() => Array(7).fill(0));

    // Fill inner 5x5 with pattern data (offset by 1 to center it)
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        if (data.pattern?.[row]?.[col] !== undefined && grid[row + 1]) {
          grid[row + 1]![col + 1] = data.pattern[row]![col];
        }
      }
    }

    // Fill outer ray positions
    data.infiniteRays.forEach((isRay, directionIndex) => {
      if (isRay) {
        const pos = RAY_POSITIONS[directionIndex];
        if (pos && grid[pos.row]?.[pos.col] !== undefined) {
          grid[pos.row]![pos.col] = 2; // Use 2 to distinguish rays from normal movement
        }
      }
    });

    return grid;
  };

  const grid = create7x7Grid();

  const handleCellClick = (row: number, col: number) => {
    if (disabled) return;

    // Center square (3,3) is always unselectable
    if (row === 3 && col === 3) return;

    // If jump is enabled, don't allow any ray toggling
    if (data.canJump) {
      const rayIndex = RAY_POSITIONS.findIndex(
        pos => pos && pos.row === row && pos.col === col
      );
      if (rayIndex !== -1) {
        return; // Don't allow ray toggling when jump is enabled
      }
    }

    // Check if this is an inner 5x5 cell (normal movement)
    if (row >= 1 && row <= 5 && col >= 1 && col <= 5) {
      const patternRow = row - 1;
      const patternCol = col - 1;

      // Check if this square is in a ray direction and that ray is enabled
      const isInRayDirection = isSquareInRayDirection(row, col);
      if (
        isInRayDirection &&
        typeof isInRayDirection === 'object' &&
        data.infiniteRays[isInRayDirection.rayIndex]
      ) {
        return; // Don't allow toggling if ray is enabled
      }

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
        pos => pos && pos.row === row && pos.col === col
      );

      if (rayIndex !== -1) {
        const newInfiniteRays = [...data.infiniteRays];
        newInfiniteRays[rayIndex] = !newInfiniteRays[rayIndex];

        // When enabling a ray, turn off jump and turn on all squares in that direction
        if (newInfiniteRays[rayIndex]) {
          const newPattern = data.pattern.map(row => [...row]);
          const direction = getRayDirection(rayIndex);

          // Fill all squares in the ray direction
          for (let i = 0; i < 5; i++) {
            for (let j = 0; j < 5; j++) {
              if (
                newPattern[i]?.[j] !== undefined &&
                isSquareInRayDirection(i + 1, j + 1, direction)
              ) {
                newPattern[i]![j] = 1;
              }
            }
          }

          onChange({
            ...data,
            pattern: newPattern,
            infiniteRays: newInfiniteRays,
            canJump: false, // Turn off jump when enabling rays
          });
        } else {
          onChange({
            ...data,
            infiniteRays: newInfiniteRays,
          });
        }
      }
    }
  };

  const getCellClass = (row: number, col: number, cellValue: number) => {
    let baseClass = 'w-6 h-6 border border-gray-300 transition-colors';

    // Center square is always unselectable
    if (row === 3 && col === 3) {
      return `${baseClass} rounded-sm bg-gray-300 cursor-not-allowed`;
    }

    // Check if square is in a ray direction and that ray is enabled
    const isInRayDirection = isSquareInRayDirection(row, col);
    const isRayLocked =
      isInRayDirection &&
      typeof isInRayDirection === 'object' &&
      data.infiniteRays[isInRayDirection.rayIndex];

    if (!isRayLocked) {
      baseClass += ' cursor-pointer';
    } else {
      baseClass += ' cursor-not-allowed';
    }

    // Inner 5x5 cells (normal movement)
    if (row >= 1 && row <= 5 && col >= 1 && col <= 5) {
      return `${baseClass} rounded-sm ${
        cellValue === 1
          ? isRayLocked
            ? 'bg-blue-300'
            : 'bg-stone-500 hover:bg-stone-600'
          : isRayLocked
            ? 'bg-blue-100'
            : 'bg-white hover:bg-gray-100'
      }`;
    }

    // Ray positions
    const rayIndex = RAY_POSITIONS.findIndex(
      pos => pos && pos.row === row && pos.col === col
    );

    if (rayIndex !== -1) {
      const isRayDisabled = data.canJump; // Rays are disabled when jump is enabled
      return `${baseClass} rounded-full ${
        cellValue === 2
          ? 'bg-blue-500 hover:bg-blue-600'
          : isRayDisabled
            ? 'bg-gray-200 cursor-not-allowed'
            : 'bg-white hover:bg-gray-100'
      }`;
    }

    // Empty outer cells
    return `${baseClass} rounded-sm bg-gray-100`;
  };

  const getCellTitle = (row: number, col: number, cellValue: number) => {
    // Center square
    if (row === 3 && col === 3) {
      return 'Piece position (cannot be changed)';
    }

    // Check if square is in a ray direction and that ray is enabled
    const isInRayDirection = isSquareInRayDirection(row, col);
    const isRayLocked =
      isInRayDirection &&
      typeof isInRayDirection === 'object' &&
      data.infiniteRays[isInRayDirection.rayIndex];

    // Inner 5x5 cells
    if (row >= 1 && row <= 5 && col >= 1 && col <= 5) {
      if (isRayLocked) {
        return 'Locked by infinite ray (cannot be changed)';
      }
      return cellValue === 1 ? 'Can move here' : 'Cannot move here';
    }

    // Ray positions
    const rayIndex = RAY_POSITIONS.findIndex(
      pos => pos && pos.row === row && pos.col === col
    );

    if (rayIndex !== -1) {
      const directionName = DIRECTION_NAMES[rayIndex];
      const isRayDisabled = data.canJump; // Rays are disabled when jump is enabled

      if (cellValue === 2) {
        return `Infinite ray: ${directionName}`;
      } else if (isRayDisabled) {
        return `Ray disabled (jump mode active): ${directionName}`;
      } else {
        return `Click to add infinite ray: ${directionName}`;
      }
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
          id={`can-jump-${uniqueId}`}
          checked={data.canJump}
          onChange={e => {
            const newCanJump = e.target.checked;
            onChange({
              ...data,
              canJump: newCanJump,
              // Turn off all infinite rays when jump is enabled
              infiniteRays: newCanJump
                ? Array(8).fill(false)
                : data.infiniteRays,
            });
          }}
          disabled={disabled}
          className="w-4 h-4 text-stone-600 bg-gray-100 border-gray-300 rounded focus:ring-stone-500 focus:ring-2"
        />
        <label
          htmlFor={`can-jump-${uniqueId}`}
          className="text-xs text-gray-600"
        >
          Can Jump Over Pieces
        </label>
      </div>
    </div>
  );
};

export default MovementPattern;
