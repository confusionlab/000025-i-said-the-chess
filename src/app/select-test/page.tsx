'use client';

import { useState } from 'react';
import { BlockRuleConfigurator } from '@/components/BlockRuleConfigurator';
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
      <BlockRuleConfigurator
        title="If"
        placeholder="Select a fruit"
        options={options}
        value={variableValue}
        onValueChange={setVariableValue}
        variant="bright"
      >
        <Input type="text" className="w-12 bg-amber-950 text-white" />
      </BlockRuleConfigurator>
    </div>
  );
}
