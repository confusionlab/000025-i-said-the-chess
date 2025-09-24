'use client';

import { useMutation } from 'convex/react';
import React, { useState, useCallback } from 'react';

import { api } from '@/convex/_generated/api';

interface EffectStep {
  op: string;
  params?: Record<string, unknown>;
}

interface EffectPlan {
  trigger: {
    event: string;
    condition?: Record<string, unknown>;
  };
  steps: EffectStep[];
  priority: number;
}

// interface Effect {
//   _id: Id<'effects'>;
//   name: string;
//   plan: EffectPlan;
//   version: number;
//   metadata?: Record<string, unknown>;
// }

interface EffectsSectionProps {
  selectedEffects: string[];
  onEffectsChange: (effects: string[]) => void;
}

// Available trigger events that match the engine
const AVAILABLE_TRIGGERS = [
  { value: 'OnMove', label: 'On Move' },
  { value: 'OnCapture', label: 'On Capture' },
  { value: 'OnCaptured', label: 'On Captured' },
  { value: 'OnCheck', label: 'On Check' },
  { value: 'OnCheckmate', label: 'On Checkmate' },
  { value: 'OnPromotion', label: 'On Promotion' },
  { value: 'OnTurnStart', label: 'On Turn Start' },
  { value: 'OnTurnEnd', label: 'On Turn End' },
  { value: 'OnGameStart', label: 'On Game Start' },
  { value: 'OnGameEnd', label: 'On Game End' },
  { value: 'OnSquareEnter', label: 'On Square Enter' },
  { value: 'OnSquareLeave', label: 'On Square Leave' },
  { value: 'OnPieceSpawn', label: 'On Piece Spawn' },
  { value: 'OnPieceDestroy', label: 'On Piece Destroy' },
];

// Available operations that match the engine (PascalCase)
const AVAILABLE_OPERATIONS = [
  { value: 'SpawnPiece', label: 'Spawn Piece', color: 'green' },
  { value: 'DestroyPiece', label: 'Destroy Piece', color: 'red' },
  { value: 'MovePiece', label: 'Move Piece', color: 'blue' },
  { value: 'TransformPiece', label: 'Transform Piece', color: 'purple' },
  { value: 'ExplodeRadius', label: 'Explode Radius', color: 'red' },
  { value: 'ApplyStatus', label: 'Apply Status', color: 'yellow' },
  { value: 'RemoveStatus', label: 'Remove Status', color: 'yellow' },
  { value: 'DamageSquare', label: 'Damage Square', color: 'red' },
  { value: 'HealSquare', label: 'Heal Square', color: 'green' },
  { value: 'TeleportPiece', label: 'Teleport Piece', color: 'blue' },
  { value: 'SwapPieces', label: 'Swap Pieces', color: 'purple' },
  { value: 'ClonePiece', label: 'Clone Piece', color: 'green' },
  { value: 'CreateBarrier', label: 'Create Barrier', color: 'gray' },
  { value: 'SendMessage', label: 'Send Message', color: 'gray' },
  { value: 'PlaySound', label: 'Play Sound', color: 'gray' },
  { value: 'PlayAnimation', label: 'Play Animation', color: 'gray' },
];

const EffectsSection: React.FC<EffectsSectionProps> = ({
  selectedEffects,
  onEffectsChange,
}) => {
  const [customEffect, setCustomEffect] = useState<EffectPlan>({
    trigger: { event: 'OnMove' },
    steps: [],
    priority: 10,
  });

  const createEffect = useMutation(api.effects.create);

  const handleCreateCustomEffect = async () => {
    if (!customEffect.trigger.event || customEffect.steps.length === 0) {
      alert('Please specify a trigger event and at least one step');
      return;
    }

    try {
      const effectName = `Custom Effect ${Date.now()}`;
      await createEffect({
        name: effectName,
        plan: customEffect,
        version: 1,
        metadata: { type: 'custom', createdBy: 'user' },
      });

      onEffectsChange([...selectedEffects, effectName]);
      setCustomEffect({
        trigger: { event: 'OnMove' },
        steps: [],
        priority: 10,
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Failed to create custom effect:', error);
      alert('Failed to create custom effect');
    }
  };

  const addStep = useCallback((stepType: string) => {
    const newStep: EffectStep = {
      op: stepType,
      params: {},
    };

    setCustomEffect(prev => ({
      ...prev,
      steps: [...prev.steps, newStep],
    }));
  }, []);

  // const updateStep = useCallback((index: number, step: EffectStep) => {
  //   setCustomEffect(prev => ({
  //     ...prev,
  //     steps: prev.steps.map((s, i) => i === index ? step : s)
  //   }));
  // }, []);

  const removeStep = useCallback((index: number) => {
    setCustomEffect(prev => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== index),
    }));
  }, []);

  return (
    <div className="space-y-6">
      {/* Custom Effects Section */}
      <div>
        <h4 className="text-lg font-medium text-gray-900 mb-4">
          Create Custom Effect
        </h4>
        <p className="text-sm text-gray-600 mb-4">
          Build custom effects using the available triggers and operations.
        </p>

        <div className="bg-gray-50 rounded-lg p-6 space-y-4">
          {/* Trigger Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Trigger Event
            </label>
            <select
              value={customEffect.trigger.event}
              onChange={e =>
                setCustomEffect(prev => ({
                  ...prev,
                  trigger: { ...prev.trigger, event: e.target.value },
                }))
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-stone-500 focus:border-transparent"
            >
              {AVAILABLE_TRIGGERS.map(trigger => (
                <option key={trigger.value} value={trigger.value}>
                  {trigger.label}
                </option>
              ))}
            </select>
          </div>

          {/* Steps */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-gray-700">
                Effect Steps
              </label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_OPERATIONS.map(operation => (
                  <button
                    key={operation.value}
                    onClick={() => addStep(operation.value)}
                    className={`text-xs px-2 py-1 rounded hover:opacity-80 ${
                      operation.color === 'red'
                        ? 'bg-red-100 text-red-800 hover:bg-red-200'
                        : operation.color === 'green'
                          ? 'bg-green-100 text-green-800 hover:bg-green-200'
                          : operation.color === 'blue'
                            ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                            : operation.color === 'purple'
                              ? 'bg-purple-100 text-purple-800 hover:bg-purple-200'
                              : operation.color === 'yellow'
                                ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                                : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                    }`}
                  >
                    + {operation.label}
                  </button>
                ))}
              </div>
            </div>

            {customEffect.steps.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p className="text-sm">No steps added yet</p>
                <p className="text-xs mt-1">
                  Add steps to define what happens when the trigger fires
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {customEffect.steps.map((step, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 bg-white p-3 rounded border border-gray-200"
                  >
                    <span className="text-sm font-medium text-gray-700">
                      {index + 1}.
                    </span>
                    <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded">
                      {step.op}
                    </span>
                    <span className="text-xs text-gray-500 flex-1">
                      {step.params
                        ? JSON.stringify(step.params)
                        : 'No parameters'}
                    </span>
                    <button
                      onClick={() => removeStep(index)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Priority */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Priority (lower numbers execute first)
            </label>
            <input
              type="number"
              value={customEffect.priority}
              onChange={e =>
                setCustomEffect(prev => ({
                  ...prev,
                  priority: parseInt(e.target.value) || 10,
                }))
              }
              className="w-32 px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-stone-500 focus:border-transparent"
              min="1"
              max="100"
            />
          </div>

          {/* Create Button */}
          <button
            onClick={handleCreateCustomEffect}
            disabled={customEffect.steps.length === 0}
            className="w-full bg-stone-600 hover:bg-stone-700 disabled:bg-gray-300  disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Create Custom Effect
          </button>
        </div>
      </div>

      {/* Selected Effects Summary */}
      {selectedEffects.length > 0 && (
        <div>
          <h4 className="text-lg font-medium text-gray-900 mb-3">
            Selected Effects ({selectedEffects.length})
          </h4>
          <div className="space-y-2">
            {selectedEffects.map((effectName, index) => (
              <div
                key={index}
                className="flex items-center justify-between bg-stone-50 border border-stone-200 rounded-lg p-3"
              >
                <span className="text-sm font-medium text-stone-800">
                  {effectName}
                </span>
                <button
                  onClick={() =>
                    onEffectsChange(
                      selectedEffects.filter(name => name !== effectName)
                    )
                  }
                  className="text-stone-600 hover:text-stone-800 "
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default EffectsSection;
