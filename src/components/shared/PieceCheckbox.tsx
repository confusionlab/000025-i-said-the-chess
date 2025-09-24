'use client';

import React from 'react';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';

interface PieceCheckboxProps {
  id: string;
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
  className?: string;
}

const PieceCheckbox: React.FC<PieceCheckboxProps> = ({
  id,
  checked,
  label,
  disabled = false,
  onChange,
  className = '',
}) => {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={checked => onChange?.(checked === true)}
        disabled={disabled}
      />
      <Label htmlFor={id}>{label}</Label>
    </div>
  );
};

export default PieceCheckbox;
