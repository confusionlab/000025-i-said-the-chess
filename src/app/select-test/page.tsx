'use client';

import { useState } from 'react';
import { BlockRuleConfigurator } from '@/components/BlockRuleConfigurator';
import { Input } from '@/components/ui/input';

export default function SelectTestPage() {
  const [variableValue, setVariableValue] = useState<string>('');

  return (
    <div className="container mx-auto space-y-8 p-8">
      <BlockRuleConfigurator
        value={variableValue}
        onValueChange={setVariableValue}
      />
    </div>
  );
}
