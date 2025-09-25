'use client';

import React from 'react';
import { Button } from '../ui/button';
import Icon from '../Icon';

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
    const handleRowsChange = (delta: number) => {
      const newRows = Math.max(4, Math.min(12, size.rows + delta));
      onChange({ ...size, rows: newRows });
    };

    const handleColsChange = (delta: number) => {
      const newCols = Math.max(4, Math.min(12, size.cols + delta));
      onChange({ ...size, cols: newCols });
    };

    return (
      <div className={`space-y-4 ${className}`}>
        <div className="flex items-center justify-center gap-4">
          {/* Rows */}
          <div className="flex flex-col items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleRowsChange(1)}
              className="h-6 w-6 p-0"
              disabled={size.rows >= 12}
            >
              <Icon name="arrow-up" className="h-4 w-4" alt="Increase rows" />
            </Button>
            <div className="text-lg font-medium">{size.rows}</div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleRowsChange(-1)}
              className="h-6 w-6 p-0"
              disabled={size.rows <= 4}
            >
              <Icon
                name="arrow-up"
                className="h-4 w-4 rotate-180"
                alt="Decrease rows"
              />
            </Button>
          </div>

          {/* "by" text */}
          <div className="text-lg font-medium text-gray-500">by</div>

          {/* Columns */}
          <div className="flex flex-col items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleColsChange(1)}
              className="h-6 w-6 p-0"
              disabled={size.cols >= 12}
            >
              <Icon
                name="arrow-up"
                className="h-4 w-4"
                alt="Increase columns"
              />
            </Button>
            <div className="text-lg font-medium">{size.cols}</div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleColsChange(-1)}
              className="h-6 w-6 p-0"
              disabled={size.cols <= 4}
            >
              <Icon
                name="arrow-up"
                className="h-4 w-4 rotate-180"
                alt="Decrease columns"
              />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // View mode - just display the size as a badge
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="rounded-full bg-stone-100 px-3 py-1 text-sm font-medium text-stone-800">
        {size.rows}×{size.cols}
      </span>
    </div>
  );
};

export default BoardSizeDisplay;
