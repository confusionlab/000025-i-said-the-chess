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
      className={`border-destructive rounded-lg border bg-red-50 p-4 ${className}`}
    >
      <h4 className="text-destructive mb-2 font-medium">
        Please fix the following issues:
      </h4>
      <ul className="text-destructive space-y-1 text-sm">
        {errors.map((error, index) => (
          <li key={index}>• {error}</li>
        ))}
      </ul>
    </div>
  );
};

export default ValidationErrorsDisplay;
