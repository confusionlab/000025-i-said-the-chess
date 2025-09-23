'use client';

import React from 'react';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

interface BoardSize {
  rows: number;
  cols: number;
}

interface BoardSizeDisplayProps {
  size: BoardSize;
  isEditing?: boolean;
  onChange?: (size: BoardSize) => void;
  className?: string;
}

const BoardSizeDisplay: React.FC<BoardSizeDisplayProps> = ({
  size,
  isEditing = false,
  onChange,
  className = '',
}) => {
  if (isEditing && onChange) {
    return (
      <div className={`space-y-4 ${className}`}>
        <Label>Board Size</Label>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <Label htmlFor="rows" className="text-xs text-muted-foreground">
              Rows
            </Label>
            <Input
              id="rows"
              type="number"
              min="4"
              max="12"
              value={size.rows}
              onChange={e =>
                onChange({
                  ...size,
                  rows: parseInt(e.target.value) || 8,
                })
              }
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="cols" className="text-xs text-muted-foreground">
              Columns
            </Label>
            <Input
              id="cols"
              type="number"
              min="4"
              max="12"
              value={size.cols}
              onChange={e =>
                onChange({
                  ...size,
                  cols: parseInt(e.target.value) || 8,
                })
              }
              className="mt-1"
            />
          </div>
        </div>
      </div>
    );
  }

  // View mode - just display the size as a badge
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="bg-stone-100 text-stone-800 px-3 py-1 rounded-full text-sm font-medium">
        {size.rows}×{size.cols}
      </span>
    </div>
  );
};

export default BoardSizeDisplay;
