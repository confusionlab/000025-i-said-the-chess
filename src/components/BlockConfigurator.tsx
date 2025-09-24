'use client';

import { useState, ReactNode } from 'react';
import { SelectWithVariable } from '@/components/SelectWithVariable';
import { Input } from '@/components/ui/input';

interface BlockRuleConfiguratorProps {
  title?: string;
  placeholder?: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onValueChange: (value: string) => void;
  children?: ReactNode;
  className?: string;
  variant?: 'bright' | 'default';
}

export function BlockRuleConfigurator({
  title = 'If',
  placeholder = 'Select an option',
  options,
  value,
  onValueChange,
  children,
  className = '',
  variant = 'bright',
}: BlockRuleConfiguratorProps) {
  return (
    <div
      className={`flex flex-col gap-4 space-y-4 rounded-4xl bg-stone-400 p-9 ${className}`}
    >
      <div className="flex items-center justify-start gap-4">
        <h3 className="mb-2 text-lg font-semibold">If</h3>
        <SelectWithVariable
          value={value}
          onValueChange={onValueChange}
          placeholder={placeholder}
          options={options}
          variant={variant}
        >
          {children || (
            <>
              <Input type="text" className="w-12 bg-amber-950 text-white" />
            </>
          )}
        </SelectWithVariable>
      </div>
      <div className="flex items-center justify-start gap-4">
        <h3 className="mb-2 text-lg font-semibold">If</h3>
        <SelectWithVariable
          value={value}
          onValueChange={onValueChange}
          placeholder={placeholder}
          options={options}
          variant={variant}
        >
          {children || (
            <>
              <Input type="text" className="w-12 bg-amber-950 text-white" />
            </>
          )}
        </SelectWithVariable>
      </div>
      <div className="flex items-center justify-start gap-4">
        <h3 className="mb-2 text-lg font-semibold">If</h3>
        <SelectWithVariable
          value={value}
          onValueChange={onValueChange}
          placeholder={placeholder}
          options={options}
          variant={variant}
        >
          {children || (
            <>
              <Input type="text" className="w-12 bg-amber-950 text-white" />
            </>
          )}
        </SelectWithVariable>
      </div>
    </div>
  );
}
