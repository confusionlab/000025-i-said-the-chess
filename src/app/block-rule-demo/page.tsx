'use client';

import { useState } from 'react';
import { BlockRuleConfigurator } from '@/components/BlockRuleConfigurator';

const BlockRuleDemo: React.FC = () => {
  const [conditionValue, setConditionValue] = useState<string>('');

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="text-center">
          <h1 className="mb-4 text-3xl font-bold text-gray-900">
            Block Rule Configurator Demo
          </h1>
          <p className="text-gray-600">
            Test the conditional piece selector functionality
          </p>
        </div>

        <div className="rounded-lg bg-white p-6 shadow-md">
          <h2 className="mb-4 text-xl font-semibold">
            Conditional Piece Selection
          </h2>
          <p className="mb-6 text-gray-600">
            Select different conditions to see how the piece selector changes:
          </p>

          <BlockRuleConfigurator
            value={conditionValue}
            onValueChange={setConditionValue}
          />

          <div className="mt-6 rounded-lg bg-gray-100 p-4">
            <h3 className="mb-2 font-semibold">Current Selection:</h3>
            <p className="text-sm text-gray-600">
              Condition:{' '}
              <span className="font-mono">{conditionValue || 'None'}</span>
            </p>
          </div>
        </div>

        <div className="rounded-lg bg-blue-50 p-6">
          <h2 className="mb-4 text-xl font-semibold text-blue-900">
            How it works:
          </h2>
          <div className="space-y-2 text-blue-800">
            <p>
              • <strong>Has Object / Doesn't Have Object:</strong> Single piece
              selector
            </p>
            <p>
              • <strong>Has More Than # Number Of Objects:</strong> Number input
              + single piece selector
            </p>
            <p>
              •{' '}
              <strong>Has Any Of Objects / Doesn't Have Any Of Objects:</strong>{' '}
              Multiple piece selector
            </p>
            <p>
              • <strong>Default:</strong> Number input
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlockRuleDemo;
