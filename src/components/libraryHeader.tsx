'use client';

import React from 'react';
import BackButton from './BackButton';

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
  subtitle,
  count,
  onAction,
  actionLabel = 'Create New',
}) => {
  return (
    <div
      className={`sticky top-0 z-100 flex flex-col items-center h-content justify-between gap-4 mb-6 py-4`}
    >
      <div className="flex items-center justify-between w-full h-content">
        <BackButton />

        <div>
          <h2 className="text-2xl font-semibold text-gray-800">{title}</h2>
          {subtitle && (
            <p className="text-gray-600 mt-1">
              {count !== undefined ? `${count} ${subtitle}` : subtitle}
            </p>
          )}
        </div>

        {onAction && (
          <div className="flex items-center gap-4">
            <button
              onClick={onAction}
              className="bg-stone-600 text-white px-6 py-2 rounded-lg transition-colors font-medium"
            >
              {actionLabel}
            </button>
          </div>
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
