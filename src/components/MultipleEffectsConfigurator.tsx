'use client';

import { useState } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { Button } from '@/components/ui/button';
import { EffectConfigurator } from '@/components/EffectConfigurator';

export interface EffectRule {
  id: string;
  whenValue: string;
  selectedWhenPieces: Id<'piece_types'>[];
  whenSelectionType?:
    | 'all'
    | 'all_player_pieces'
    | 'all_object_pieces'
    | 'specific';
  conditionValue: string;
  selectedPiece: Id<'piece_types'>[];
  selectedPiecesMultiple: Id<'piece_types'>[];
  numberValue: string;
  thenValue: string;
  selectedThenPiece: Id<'piece_types'>[];
  targetSquareFile: string;
  targetSquareRank: string;
}

interface MultipleEffectsConfiguratorProps {
  className?: string;
  effectRules?: EffectRule[];
  onEffectRulesChange?: (effectRules: EffectRule[]) => void;
  maxRules?: number;
  isKing?: boolean;
  disabled?: boolean;
}

const createDefaultEffectRule = (id: string): EffectRule => ({
  id,
  whenValue: 'OnCaptured',
  selectedWhenPieces: [],
  conditionValue: 'always',
  selectedPiece: [],
  selectedPiecesMultiple: [],
  numberValue: '1',
  thenValue: 'TransformPiece',
  selectedThenPiece: [],
  targetSquareFile: 'a',
  targetSquareRank: '1',
});

export function MultipleEffectsConfigurator({
  className = '',
  effectRules: externalEffectRules,
  onEffectRulesChange,
  maxRules = 10,
  isKing = false,
  disabled = false,
}: MultipleEffectsConfiguratorProps) {
  // Internal state for when no external props are provided
  const [internalEffectRules, setInternalEffectRules] = useState<EffectRule[]>(
    []
  );

  // Use external props if provided, otherwise use internal state
  const effectRules = externalEffectRules ?? internalEffectRules;
  const setEffectRules = onEffectRulesChange ?? setInternalEffectRules;

  const addEffectRule = () => {
    if (effectRules.length < maxRules) {
      const newRule = createDefaultEffectRule(`effect-${Date.now()}`);
      setEffectRules([...effectRules, newRule]);
    }
  };

  const deleteEffectRule = (ruleId: string) => {
    // Allow deleting all rules - no minimum requirement
    setEffectRules(effectRules.filter(rule => rule.id !== ruleId));
  };

  const updateEffectRule = (ruleId: string, updates: Partial<EffectRule>) => {
    setEffectRules(
      effectRules.map(rule =>
        rule.id === ruleId ? { ...rule, ...updates } : rule
      )
    );
  };

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      <div className="flex flex-col gap-4">
        {effectRules.map((rule, index) => (
          <div key={rule.id} className="relative">
            <EffectConfigurator
              className={index > 0 ? 'mt-2' : ''}
              whenValue={rule.whenValue}
              onWhenChange={value =>
                updateEffectRule(rule.id, { whenValue: value })
              }
              selectedWhenPieces={rule.selectedWhenPieces}
              onSelectedWhenPiecesChange={(pieces, selectionType) =>
                updateEffectRule(rule.id, {
                  selectedWhenPieces: pieces,
                  whenSelectionType: selectionType,
                })
              }
              whenSelectionType={rule.whenSelectionType}
              conditionValue={rule.conditionValue}
              onConditionChange={value =>
                updateEffectRule(rule.id, { conditionValue: value })
              }
              selectedPiece={rule.selectedPiece}
              onSelectedPieceChange={pieces =>
                updateEffectRule(rule.id, { selectedPiece: pieces })
              }
              selectedPiecesMultiple={rule.selectedPiecesMultiple}
              onSelectedPiecesMultipleChange={pieces =>
                updateEffectRule(rule.id, { selectedPiecesMultiple: pieces })
              }
              numberValue={rule.numberValue}
              onNumberValueChange={value =>
                updateEffectRule(rule.id, { numberValue: value })
              }
              thenValue={rule.thenValue}
              onThenChange={value =>
                updateEffectRule(rule.id, { thenValue: value })
              }
              selectedThenPiece={rule.selectedThenPiece}
              onThenPieceChange={pieces =>
                updateEffectRule(rule.id, { selectedThenPiece: pieces })
              }
              targetSquareFile={rule.targetSquareFile}
              onTargetSquareFileChange={value =>
                updateEffectRule(rule.id, { targetSquareFile: value })
              }
              targetSquareRank={rule.targetSquareRank}
              onTargetSquareRankChange={value =>
                updateEffectRule(rule.id, { targetSquareRank: value })
              }
              showDeleteButton={!disabled}
              onDelete={() => deleteEffectRule(rule.id)}
              isKing={isKing}
              disabled={disabled}
            />
          </div>
        ))}
      </div>

      {effectRules.length < maxRules && !disabled && (
        <div className="flex justify-center">
          <Button
            onClick={addEffectRule}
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
            Add New Effect Rule
          </Button>
        </div>
      )}
    </div>
  );
}
