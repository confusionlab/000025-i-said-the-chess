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
  className = '',
}) => {
  return (
    <div
      className={`sticky top-0 z-10 bg-white dark:bg-gray-900 flex items-center justify-between mb-6 py-4 ${className}`}
    >
      <BackButton />

      <div>
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200">
          {title}
        </h2>
        {subtitle && (
          <p className="text-gray-600 dark:text-gray-400 mt-1">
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
  );
};

export default LibraryHeader;
