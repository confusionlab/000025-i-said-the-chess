'use client';

import React from 'react';
import BackButton from './BackButton';
import { Button } from './ui/button';

interface LibraryHeaderProps {
  title: string;
  subtitle?: string;
  count?: number;
  onAction?: () => void;
  actionLabel?: string;
  className?: string;
}

const LibraryHeader: React.FC<LibraryHeaderProps> = ({
  title,
  onAction,
  actionLabel = 'Create New',
}) => {
  return (
    <div
      className={`sticky top-0 z-100 flex flex-col items-center h-content justify-between gap-4 mb-6 py-4`}
    >
      <div className="flex items-center justify-between w-full h-content">
        <BackButton />

        <h2 className="absolute left-1/2 -translate-x-1/2 text-4xl font-semibold text-gray-800">
          {title}
        </h2>
        {onAction && (
          <Button variant="link" onClick={onAction}>
            {actionLabel}
          </Button>
        )}
      </div>
      {/* Example image, replace src with your desired image path */}
      <div className="w-full flex-shrink-0">
        <img src="/assets/horizontal-line.png" alt="" className="w-full" />
      </div>
    </div>
  );
};

export default LibraryHeader;
