'use client';

import React from 'react';

interface ValidationErrorsDisplayProps {
  errors: string[];
  className?: string;
}

const ValidationErrorsDisplay: React.FC<ValidationErrorsDisplayProps> = ({
  errors,
  className = '',
}) => {
  if (errors.length === 0) {
    return null;
  }

  return (
    <div
      className={`border border-destructive rounded-lg p-4 bg-red-50 ${className}`}
    >
      <h4 className="text-destructive font-medium mb-2">
        Please fix the following issues:
      </h4>
      <ul className="text-sm text-destructive space-y-1">
        {errors.map((error, index) => (
          <li key={index}>• {error}</li>
        ))}
      </ul>
    </div>
  );
};

export default ValidationErrorsDisplay;
