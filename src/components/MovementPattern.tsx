'use client';

import React from 'react';
import { Checkbox } from './ui/checkbox';
import { Label } from './ui/label';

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

    // If jump is disabled, don't allow toggling straight/diagonal positions
    if (!data.canJump) {
      // Check if this is a straight or diagonal position in the inner 5x5 grid
      if (row >= 1 && row <= 5 && col >= 1 && col <= 5) {
        const patternRow = row - 1;
        const patternCol = col - 1;

        // Define the 8 restricted positions (straight and diagonal from center)
        const restrictedPositions = [
          [0, 1], // up
          [0, 3], // up
          [1, 0], // up-left
          [1, 4], // up-right
          [3, 0], // down-left
          [3, 4], // down-right
          [4, 1], // down
          [4, 3], // down
        ];

        const isRestricted = restrictedPositions.some(
          ([r, c]) => r === patternRow && c === patternCol
        );

        if (isRestricted) {
          return; // Don't allow toggling restricted positions when jump is off
        }
      }
    }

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
      return `${baseClass} rounded-sm bg-gray-300 cursor-not-allowed opacity-0`;
    }

    // Check if this is a restricted position when jump is off
    let isRestricted = false;
    if (!data.canJump && row >= 1 && row <= 5 && col >= 1 && col <= 5) {
      const patternRow = row - 1;
      const patternCol = col - 1;

      const restrictedPositions = [
        [0, 1], // up
        [0, 3], // up
        [1, 0], // up-left
        [1, 4], // up-right
        [3, 0], // down-left
        [3, 4], // down-right
        [4, 1], // down
        [4, 3], // down
      ];

      isRestricted = restrictedPositions.some(
        ([r, c]) => r === patternRow && c === patternCol
      );
    }

    // Check if square is in a ray direction and that ray is enabled
    const isInRayDirection = isSquareInRayDirection(row, col);
    const isRayLocked =
      isInRayDirection &&
      typeof isInRayDirection === 'object' &&
      data.infiniteRays[isInRayDirection.rayIndex];

    if (!isRayLocked && !isRestricted) {
      baseClass += ' cursor-pointer';
    } else {
      baseClass += ' cursor-not-allowed';
    }

    // Inner 5x5 cells (normal movement)
    if (row >= 1 && row <= 5 && col >= 1 && col <= 5) {
      // Make restricted positions completely invisible
      if (isRestricted) {
        return `${baseClass} rounded-sm opacity-0 cursor-not-allowed`;
      }

      return `${baseClass} rounded-sm ${
        cellValue === 1
          ? isRayLocked
            ? 'bg-[#CC6F26] opacity-75' // 20% darker (#CC6F26) and 25% more muted (opacity-75)
            : 'bg-[#FF9430] hover:bg-[#FF9430]/80'
          : isRayLocked
            ? 'bg-[#CC6F26]/30 opacity-75' // 20% darker and 25% more muted
            : 'bg-paper hover:bg-gray-100'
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
          ? 'bg-[#FF9430] hover:bg-[#FF9430]/80'
          : isRayDisabled
            ? 'bg-paper-grey cursor-not-allowed opacity-0'
            : 'bg-paper hover:bg-gray-100'
      }`;
    }

    // Empty outer cells
    return `${baseClass} rounded-sm bg-gray-100 opacity-0`;
  };

  // Helper function to get rotation angle for each ray direction
  const getRayRotation = (rayIndex: number): number => {
    const rotations = [0, 180, 270, 90, 315, 45, 225, 135]; // degrees
    return rotations[rayIndex] || 0;
  };

  const getCellTitle = (row: number, col: number, cellValue: number) => {
    // Center square
    if (row === 3 && col === 3) {
      return 'Piece position (cannot be changed)';
    }

    // Check if this is a restricted position when jump is off
    let isRestricted = false;
    if (!data.canJump && row >= 1 && row <= 5 && col >= 1 && col <= 5) {
      const patternRow = row - 1;
      const patternCol = col - 1;

      const restrictedPositions = [
        [0, 1], // up
        [0, 3], // up
        [1, 0], // up-left
        [1, 4], // up-right
        [3, 0], // down-left
        [3, 4], // down-right
        [4, 1], // down
        [4, 3], // down
      ];

      isRestricted = restrictedPositions.some(
        ([r, c]) => r === patternRow && c === patternCol
      );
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
      if (isRestricted) {
        return 'Restricted when jump is off (cannot be changed)';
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
      <div className="bg-paper-grey grid grid-cols-7 gap-1 rounded-lg p-3">
        {grid.map((row, rowIndex) =>
          row.map((cell, colIndex) => {
            const rayIndex = RAY_POSITIONS.findIndex(
              pos => pos && pos.row === rowIndex && pos.col === colIndex
            );
            const isRayPosition = rayIndex !== -1;
            const isRayEnabled = isRayPosition && data.infiniteRays[rayIndex];
            const isRayDisabled = isRayPosition && data.canJump;

            return (
              <div
                key={`${rowIndex}-${colIndex}`}
                className={getCellClass(rowIndex, colIndex, cell)}
                title={getCellTitle(rowIndex, colIndex, cell)}
                onClick={() => handleCellClick(rowIndex, colIndex)}
              >
                {isRayPosition && (
                  <div
                    className={`flex h-full w-full items-center justify-center text-xs font-bold ${
                      isRayEnabled ? 'text-white' : 'text-stone-400'
                    }`}
                    style={{
                      transform: `rotate(${getRayRotation(rayIndex)}deg)`,
                    }}
                  >
                    ↑
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Can Jump Option */}
      <div className="flex items-center">
        <Checkbox
          id={`can-jump-${uniqueId}`}
          checked={data.canJump}
          onCheckedChange={checked => {
            const newCanJump = checked === true;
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
        />
        <Label
          htmlFor={`can-jump-${uniqueId}`}
          className="text-sm text-gray-600"
        >
          Can Jump
        </Label>
      </div>
    </div>
  );
};

export default MovementPattern;
