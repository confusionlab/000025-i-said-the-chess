'use client';

import * as React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface SelectWithVariableProps {
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  options: Array<{ value: string; label: string }>;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  disabled?: boolean;
  variant?: 'default' | 'bright' | 'dark';
  children?: React.ReactNode;
}

const SelectWithVariable = React.forwardRef<
  React.ElementRef<typeof SelectTrigger>,
  SelectWithVariableProps
>(
  (
    {
      value,
      onValueChange,
      placeholder = 'Select an option',
      options,
      className,
      triggerClassName,
      contentClassName,
      disabled = false,
      variant = 'default',
      children,
      ...props
    },
    ref
  ) => {
    const getVariantClasses = () => {
      switch (variant) {
        case 'bright':
          return {
            trigger: 'bg-white border-gray-200 hover:bg-gray-50',
            content: 'bg-white border-gray-200',
          };
        case 'dark':
          return {
            trigger: 'bg-gray-900 border-gray-700 text-white hover:bg-gray-800',
            content: 'bg-gray-900 border-gray-700 text-white',
          };
        default:
          return {
            trigger: 'bg-background',
            content: 'bg-popover text-popover-foreground',
          };
      }
    };

    const variantClasses = getVariantClasses();

    return (
      <div className="flex h-full w-full items-center justify-center bg-blue-500">
        <Select value={value} onValueChange={onValueChange} disabled={disabled}>
          <SelectTrigger
            ref={ref}
            className={cn(
              'w-fit',
              variantClasses.trigger,
              triggerClassName,
              className
            )}
            {...props}
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent
            className={cn(variantClasses.content, contentClassName)}
          >
            {options.map(option => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex h-full w-full items-center justify-center bg-red-500">
          {children}
        </div>
      </div>
    );
  }
);

SelectWithVariable.displayName = 'SelectWithVariable';

export { SelectWithVariable };
export type { SelectWithVariableProps };
