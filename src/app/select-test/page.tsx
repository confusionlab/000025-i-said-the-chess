'use client';

import { useState } from 'react';
import { SelectWithVariable } from '@/components/SelectWithVariable';

export default function SelectTestPage() {
  const [variableValue, setVariableValue] = useState<string>('');

  const options = [
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
    { value: 'orange', label: 'Orange' },
    { value: 'grape', label: 'Grape' },
    { value: 'strawberry', label: 'Strawberry' },
  ];

  return (
    <div className="container mx-auto space-y-8 p-8">
      <div className="space-y-4">
        <h3 className="mb-2 text-lg font-semibold">
          SelectWithVariable - Default
        </h3>
        <SelectWithVariable
          value={variableValue}
          onValueChange={setVariableValue}
          placeholder="Select a fruit"
          options={options}
        >
          <p className="font-bold text-white">Hello from children!</p>
        </SelectWithVariable>
        <p className="text-muted-foreground text-sm">
          Selected: {variableValue || 'None'}
        </p>
      </div>

      <div className="space-y-4">
        <h3 className="mb-2 text-lg font-semibold">
          SelectWithVariable - Bright Variant
        </h3>
        <SelectWithVariable
          value={variableValue}
          onValueChange={setVariableValue}
          placeholder="Select a fruit"
          options={options}
          variant="bright"
        >
          <div className="text-center">
            <span className="font-semibold text-green-600">✓</span>
            <p className="text-sm text-green-600">Custom content</p>
          </div>
        </SelectWithVariable>
        <p className="text-muted-foreground text-sm">
          Selected: {variableValue || 'None'}
        </p>
      </div>

      <div className="space-y-4">
        <h3 className="mb-2 text-lg font-semibold">
          SelectWithVariable - Dark Variant
        </h3>
        <SelectWithVariable
          value={variableValue}
          onValueChange={setVariableValue}
          placeholder="Select a fruit"
          options={options}
          variant="dark"
        >
          <button className="rounded bg-yellow-500 px-3 py-1 text-sm font-medium text-black hover:bg-yellow-600">
            Click me!
          </button>
        </SelectWithVariable>
        <p className="text-muted-foreground text-sm">
          Selected: {variableValue || 'None'}
        </p>
      </div>
    </div>
  );
}
