'use client';

import { useState } from 'react';
import { SelectWithVariable } from '@/components/SelectWithVariable';
import { Input } from '@/components/ui/input';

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
      <div className="gap-4 space-y-4 rounded-4xl bg-stone-400 p-9">
        <div className="flex items-center justify-start gap-4">
          <h3 className="mb-2 text-lg font-semibold">If</h3>
          <SelectWithVariable
            value={variableValue}
            onValueChange={setVariableValue}
            placeholder="Select a fruit"
            options={options}
            variant="bright"
          >
            <>
              <Input type="text" className="w-12 bg-amber-950 text-white" />
            </>
          </SelectWithVariable>
        </div>
      </div>
    </div>
  );
}
