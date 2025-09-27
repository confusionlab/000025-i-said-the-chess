'use client';

import { useState } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { Button } from '@/components/ui/button';
import { BlockRuleConfigurator } from '@/components/BlockRuleConfigurator';

export interface BlockRule {
  id: string;
  conditionValue: string;
  selectedPiece: Id<'piece_types'>[];
  selectedPiecesMultiple: Id<'piece_types'>[];
  numberValue: string;
  blockValue: string;
  selectedBlockPieces: Id<'piece_types'>[];
  blockSelectionType?:
    | 'all'
    | 'all_player_pieces'
    | 'all_object_pieces'
    | 'specific';
  selectedExceptPieces: Id<'piece_types'>[];
}

interface MultipleBlockRulesConfiguratorProps {
  className?: string;
  blockRules?: BlockRule[];
  onBlockRulesChange?: (blockRules: BlockRule[]) => void;
  maxRules?: number;
  disabled?: boolean;
}

const createDefaultBlockRule = (id: string): BlockRule => ({
  id,
  conditionValue: 'always',
  selectedPiece: [],
  selectedPiecesMultiple: [],
  numberValue: '1',
  blockValue: 'attacker',
  selectedBlockPieces: [],
  selectedExceptPieces: [],
});

export function MultipleBlockRulesConfigurator({
  className = '',
  blockRules: externalBlockRules,
  onBlockRulesChange,
  maxRules = 10,
  disabled = false,
}: MultipleBlockRulesConfiguratorProps) {
  // Internal state for when no external props are provided
  const [internalBlockRules, setInternalBlockRules] = useState<BlockRule[]>([]);

  // Use external props if provided, otherwise use internal state
  const blockRules = externalBlockRules ?? internalBlockRules;
  const setBlockRules = onBlockRulesChange ?? setInternalBlockRules;

  const addBlockRule = () => {
    if (blockRules.length < maxRules) {
      const newRule = createDefaultBlockRule(`rule-${Date.now()}`);
      setBlockRules([...blockRules, newRule]);
    }
  };

  const deleteBlockRule = (ruleId: string) => {
    // Allow deleting all rules - no minimum requirement
    setBlockRules(blockRules.filter(rule => rule.id !== ruleId));
  };

  const updateBlockRule = (ruleId: string, updates: Partial<BlockRule>) => {
    setBlockRules(
      blockRules.map(rule =>
        rule.id === ruleId ? { ...rule, ...updates } : rule
      )
    );
  };

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      <div className="flex flex-col gap-4">
        {blockRules.map((rule, index) => (
          <div key={rule.id} className="relative">
            <BlockRuleConfigurator
              className={index > 0 ? 'mt-2' : ''}
              conditionValue={rule.conditionValue}
              onConditionChange={value =>
                updateBlockRule(rule.id, { conditionValue: value })
              }
              selectedPiece={rule.selectedPiece}
              onSelectedPieceChange={pieces =>
                updateBlockRule(rule.id, { selectedPiece: pieces })
              }
              selectedPiecesMultiple={rule.selectedPiecesMultiple}
              onSelectedPiecesMultipleChange={pieces =>
                updateBlockRule(rule.id, { selectedPiecesMultiple: pieces })
              }
              numberValue={rule.numberValue}
              onNumberValueChange={value =>
                updateBlockRule(rule.id, { numberValue: value })
              }
              blockValue={rule.blockValue}
              onBlockValueChange={value =>
                updateBlockRule(rule.id, { blockValue: value })
              }
              selectedBlockPieces={rule.selectedBlockPieces}
              onSelectedBlockPiecesChange={(pieces, selectionType) =>
                updateBlockRule(rule.id, {
                  selectedBlockPieces: pieces,
                  blockSelectionType: selectionType,
                })
              }
              blockSelectionType={rule.blockSelectionType}
              selectedExceptPieces={rule.selectedExceptPieces}
              onSelectedExceptPiecesChange={pieces =>
                updateBlockRule(rule.id, { selectedExceptPieces: pieces })
              }
              showDeleteButton={!disabled}
              onDelete={() => deleteBlockRule(rule.id)}
              disabled={disabled}
            />
          </div>
        ))}
      </div>

      {blockRules.length < maxRules && !disabled && (
        <div className="flex justify-center">
          <Button
            onClick={addBlockRule}
            variant="outline"
            className="flex items-center gap-2 px-6 py-2 text-sm"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            Add New Block Rule
          </Button>
        </div>
      )}
    </div>
  );
}
