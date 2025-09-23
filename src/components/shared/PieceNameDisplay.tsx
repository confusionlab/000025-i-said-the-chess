'use client';

import React from 'react';

interface PieceNameDisplayProps {
  name: string;
  placeholder?: string;
  isEditing?: boolean;
  onChange?: (name: string) => void;
  className?: string;
}

const PieceNameDisplay: React.FC<PieceNameDisplayProps> = ({
  name,
  placeholder = "Piece Name",
  isEditing = false,
  onChange,
  className = ""
}) => {
  if (isEditing && onChange) {
    return (
      <input
        type="text"
        value={name}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={`text-7xl font-bold text-center border-2 border-dashed border-gray-300 bg-transparent hover:border-gray-400 focus:border-blue-500 focus:outline-none px-4 py-2 rounded-lg w-full max-w-md ${className}`}
        autoFocus
      />
    );
  }

  return (
    <h1 className={`text-7xl font-bold ${className}`}>
      {name || 'New Piece'}
    </h1>
  );
};

export default PieceNameDisplay;
