'use client';

import React from 'react';

interface BoardNameDisplayProps {
  name: string;
  placeholder?: string;
  isEditing?: boolean;
  onChange?: (name: string) => void;
  className?: string;
}

const BoardNameDisplay: React.FC<BoardNameDisplayProps> = ({
  name,
  placeholder = 'Board Name',
  isEditing = false,
  onChange,
  className = '',
}) => {
  if (isEditing && onChange) {
    return (
      <input
        type="text"
        value={name}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full max-w-md rounded-lg border-2 border-dashed border-gray-300 bg-transparent px-4 py-2 text-center text-7xl font-bold hover:border-gray-400 focus:border-blue-500 focus:outline-none ${className}`}
        autoFocus
      />
    );
  }

  return (
    <h1 className={`text-7xl font-bold ${className}`}>{name || 'New Board'}</h1>
  );
};

export default BoardNameDisplay;
