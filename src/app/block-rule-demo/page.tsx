'use client';

import { useState } from 'react';
import {
  MultipleBlockRulesConfigurator,
  BlockRule,
} from '@/components/MultipleBlockRulesConfigurator';

const BlockRuleDemo: React.FC = () => {
  const [blockRules, setBlockRules] = useState<BlockRule[]>([]);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="text-center">
          <h1 className="mb-4 text-3xl font-bold text-gray-900">
            Multiple Block Rules Configurator Demo
          </h1>
          <p className="text-gray-600">
            Test the multiple block rules functionality with add/delete
            capabilities
          </p>
        </div>

        <div className="rounded-lg bg-white p-6 shadow-md">
          <h2 className="mb-4 text-xl font-semibold">Multiple Block Rules</h2>
          <p className="mb-6 text-gray-600">
            Create multiple block rules and manage them with the add/delete
            buttons:
          </p>

          <MultipleBlockRulesConfigurator
            blockRules={blockRules}
            onBlockRulesChange={setBlockRules}
          />

          <div className="mt-6 rounded-lg bg-gray-100 p-4">
            <h3 className="mb-2 font-semibold">
              Current Block Rules ({blockRules.length}):
            </h3>
            <div className="space-y-2">
              {blockRules.map((rule, index) => (
                <div key={rule.id} className="text-sm text-gray-600">
                  Rule {index + 1}: {rule.conditionValue} → {rule.blockValue}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-blue-50 p-6">
          <h2 className="mb-4 text-xl font-semibold text-blue-900">
            How it works:
          </h2>
          <div className="space-y-2 text-blue-800">
            <p>
              • <strong>Add New Block Rule:</strong> Click the button to create
              multiple block rules
            </p>
            <p>
              • <strong>Delete Rules:</strong> Use the red X button in the
              top-right of each rule to delete it
            </p>
            <p>
              • <strong>Condition Types:</strong> Choose from various conditions
              like "Always", "Has Object", etc.
            </p>
            <p>
              • <strong>Block Types:</strong> Choose what to block - "Me from
              capturing" or "Me from getting captured by"
            </p>
            <p>
              • <strong>Exceptions:</strong> Specify pieces that are exceptions
              to the block rule
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlockRuleDemo;
