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
import { cva, type VariantProps } from 'class-variance-authority';

const selectVariants = cva(
  'flex h-10 w-fit items-center justify-between rounded-md px-3 py-2 text-lg focus:outline-none disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        transparent:
          'bg-transparent border-none focus:ring-0 focus:ring-offset-0',
        bright: 'bg-white border-none focus:ring-0 focus:ring-offset-0',
        dark: 'bg-gray-900 border-none text-white focus:ring-0 focus:ring-offset-0',
      },
    },
    defaultVariants: {
      variant: 'transparent',
    },
  }
);

const contentVariants = cva(
  'relative z-50 max-h-[--radix-select-content-available-height] min-w-[8rem] origin-[--radix-select-content-transform-origin] overflow-x-hidden overflow-y-auto rounded-md border shadow-md',
  {
    variants: {
      variant: {
        default: 'bg-popover text-popover-foreground',
        bright: 'bg-white border-gray-200',
        dark: 'bg-gray-900 border-gray-700 text-white',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

interface SelectWithVariableProps
  extends React.ComponentPropsWithoutRef<typeof SelectTrigger>,
    VariantProps<typeof selectVariants> {
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  options: Array<{ value: string; label: string; displayLabel?: string }>;
  triggerClassName?: string;
  contentClassName?: string;
  disabled?: boolean;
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
      variant,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div className="bg-paper flex h-full w-fit items-center justify-center rounded-full bg-stone-100 px-2 py-1.5">
        <Select value={value} onValueChange={onValueChange} disabled={disabled}>
          <SelectTrigger
            ref={ref}
            className={cn(
              selectVariants({ variant: 'transparent' }),
              triggerClassName,
              '[&>span]:line-clamp-none [&>span]:inline-block [&>span]:w-fit [&>span]:whitespace-nowrap',
              disabled &&
                '!opacity-100 [&>span]:text-black [&>svg]:hidden [&[data-state="open"]>svg]:hidden'
            )}
            {...props}
          >
            <SelectValue placeholder={placeholder}>
              {value
                ? options.find(option => option.value === value)
                    ?.displayLabel ||
                  options.find(option => option.value === value)?.label
                : placeholder}
            </SelectValue>
          </SelectTrigger>
          <SelectContent
            className={cn(
              contentVariants({ variant: 'bright' }),
              contentClassName
            )}
          >
            {options.map(option => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex h-full w-full items-center justify-start gap-2">
          {children}
        </div>
      </div>
    );
  }
);

SelectWithVariable.displayName = 'SelectWithVariable';

export { SelectWithVariable };
export type { SelectWithVariableProps };
