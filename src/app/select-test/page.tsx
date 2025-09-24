'use client';

import { useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function SelectTestPage() {
  const [value, setValue] = useState<string>('');

  const options = [
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
    { value: 'orange', label: 'Orange' },
    { value: 'grape', label: 'Grape' },
    { value: 'strawberry', label: 'Strawberry' },
  ];

  return (
    <div className="container mx-auto space-y-8 p-8">
      <div className="space-y-2 text-center">
        <h1 className="text-4xl font-bold">Select Component Test</h1>
        <p className="text-muted-foreground">
          Testing the shadcn/ui Select component
        </p>
      </div>

      <div className="mx-auto max-w-md space-y-4">
        <div>
          <h3 className="mb-2 text-lg font-semibold">Bright Select</h3>
          <Select value={value} onValueChange={setValue}>
            <SelectTrigger className="select-bright w-full">
              <SelectValue placeholder="Select a fruit" />
            </SelectTrigger>
            <SelectContent>
              {options.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <h3 className="mb-2 text-lg font-semibold">Dark Select</h3>
          <Select value={value} onValueChange={setValue}>
            <SelectTrigger
              className="select-dark w-full"
              style={{ backgroundColor: '#1e293b' }}
            >
              <SelectValue placeholder="Select a fruit" />
            </SelectTrigger>
            <SelectContent>
              {options.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <p className="text-muted-foreground mt-2 text-sm">
          Selected: {value || 'None'}
        </p>
      </div>
    </div>
  );
}
