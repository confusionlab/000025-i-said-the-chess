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
    when?: Record<string, unknown>;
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

interface EffectsTabProps {
  selectedEffects: string[];
  onEffectsChange: (effects: string[]) => void;
}

const EFFECT_PRESETS = [
  {
    id: 'explode_on_captured',
    name: 'Explode on Captured',
    description:
      'When this piece is captured, explode all pieces in a 3x3 area',
    trigger: 'OnCaptured',
    steps: [
      {
        op: 'explode',
        params: {
          area: 'square',
          radius: 1,
          affects: 'all',
        },
      },
    ],
    priority: 10,
  },
  {
    id: 'spawn_on_capture',
    name: 'Spawn on Capture',
    description:
      'When this piece captures another, spawn a pawn at the capture square',
    trigger: 'OnCapture',
    steps: [
      {
        op: 'spawn',
        params: {
          pieceType: 'pawn',
          color: 'same',
          location: 'capture_square',
          limit: 1,
        },
      },
    ],
    priority: 5,
  },
  {
    id: 'teleport_on_move',
    name: 'Teleport on Move',
    description: 'After moving, teleport to a random empty square',
    trigger: 'OnMove',
    steps: [
      {
        op: 'transform',
        params: {
          action: 'teleport',
          target: 'self',
          location: 'random_empty',
          condition: 'randomChance',
          chance: 0.3,
        },
      },
    ],
    priority: 15,
  },
  {
    id: 'burning_status',
    name: 'Burning Status',
    description: 'At turn start, damage adjacent pieces if burning',
    trigger: 'OnTurnStart',
    steps: [
      {
        op: 'if',
        params: {
          condition: {
            type: 'hasStatus',
            status: 'burning',
            target: 'self',
          },
          then: [
            {
              op: 'explode',
              params: {
                area: 'cross',
                radius: 1,
                affects: 'enemy',
              },
            },
            {
              op: 'status',
              params: {
                action: 'decrement',
                status: 'burning',
                target: 'self',
              },
            },
          ],
        },
      },
    ],
    priority: 20,
  },
  {
    id: 'polymorph_on_capture',
    name: 'Polymorph on Capture',
    description: 'When capturing a knight, transform into a queen',
    trigger: 'OnCapture',
    steps: [
      {
        op: 'if',
        params: {
          condition: {
            type: 'pieceTypeIs',
            pieceType: 'knight',
            target: 'captured',
          },
          then: [
            {
              op: 'transform',
              params: {
                action: 'changeType',
                target: 'self',
                newType: 'queen',
              },
            },
          ],
        },
      },
    ],
    priority: 8,
  },
  {
    id: 'chain_reaction',
    name: 'Chain Reaction',
    description: 'When captured, cause captured piece to also explode',
    trigger: 'OnCaptured',
    steps: [
      {
        op: 'sequence',
        params: {
          steps: [
            {
              op: 'explode',
              params: {
                area: 'square',
                radius: 1,
                affects: 'enemy',
              },
            },
            {
              op: 'spawn',
              params: {
                pieceType: 'pawn',
                color: 'enemy',
                location: 'self',
                condition: 'randomChance',
                chance: 0.5,
              },
            },
          ],
        },
      },
    ],
    priority: 12,
  },
];

const EffectsTab: React.FC<EffectsTabProps> = ({
  selectedEffects,
  onEffectsChange,
}) => {
  // const [activePreset, setActivePreset] = useState<string | null>(null);
  const [customEffect, setCustomEffect] = useState<EffectPlan>({
    trigger: { event: 'OnMove' },
    steps: [],
    priority: 10,
  });

  // const existingEffects = useQuery(api.effects.list, {});
  const createEffect = useMutation(api.effects.create);

  const handlePresetSelect = useCallback(
    (presetId: string) => {
      const preset = EFFECT_PRESETS.find(p => p.id === presetId);
      if (!preset) return;

      if (selectedEffects.includes(preset.name)) {
        // Remove effect
        onEffectsChange(selectedEffects.filter(name => name !== preset.name));
      } else {
        // Add effect
        onEffectsChange([...selectedEffects, preset.name]);
      }
    },
    [selectedEffects, onEffectsChange]
  );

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
      {/* Presets Section */}
      <div>
        <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
          Effect Presets
        </h4>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Choose from pre-built effects or create your own custom effects.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EFFECT_PRESETS.map(preset => (
            <div
              key={preset.id}
              className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                selectedEffects.includes(preset.name)
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
              onClick={() => handlePresetSelect(preset.id)}
            >
              <div className="flex items-start justify-between mb-2">
                <h5 className="font-medium text-gray-900 dark:text-gray-100">
                  {preset.name}
                </h5>
                <input
                  type="checkbox"
                  checked={selectedEffects.includes(preset.name)}
                  onChange={() => handlePresetSelect(preset.id)}
                  className="w-4 h-4 text-amber-600 bg-gray-100 border-gray-300 rounded focus:ring-amber-500 dark:focus:ring-amber-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                />
              </div>

              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                {preset.description}
              </p>

              <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-500">
                <span className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                  {preset.trigger}
                </span>
                <span>Priority: {preset.priority}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Custom Effects Section */}
      <div>
        <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
          Create Custom Effect
        </h4>

        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6 space-y-4">
          {/* Trigger Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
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
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            >
              <option value="OnMove">On Move</option>
              <option value="OnCapture">On Capture</option>
              <option value="OnCaptured">On Captured</option>
              <option value="OnTurnStart">On Turn Start</option>
              <option value="OnTurnEnd">On Turn End</option>
            </select>
          </div>

          {/* Steps */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Effect Steps
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => addStep('explode')}
                  className="text-xs bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 px-2 py-1 rounded hover:bg-red-200 dark:hover:bg-red-800"
                >
                  + Explode
                </button>
                <button
                  onClick={() => addStep('spawn')}
                  className="text-xs bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-2 py-1 rounded hover:bg-green-200 dark:hover:bg-green-800"
                >
                  + Spawn
                </button>
                <button
                  onClick={() => addStep('transform')}
                  className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded hover:bg-blue-200 dark:hover:bg-blue-800"
                >
                  + Transform
                </button>
              </div>
            </div>

            {customEffect.steps.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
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
                    className="flex items-center gap-3 bg-white dark:bg-gray-800 p-3 rounded border border-gray-200 dark:border-gray-600"
                  >
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {index + 1}.
                    </span>
                    <span className="text-sm font-mono bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                      {step.op}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 flex-1">
                      {step.params
                        ? JSON.stringify(step.params)
                        : 'No parameters'}
                    </span>
                    <button
                      onClick={() => removeStep(index)}
                      className="text-red-500 hover:text-red-700 dark:hover:text-red-400"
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
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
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
              className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              min="1"
              max="100"
            />
          </div>

          {/* Create Button */}
          <button
            onClick={handleCreateCustomEffect}
            disabled={customEffect.steps.length === 0}
            className="w-full bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Create Custom Effect
          </button>
        </div>
      </div>

      {/* Selected Effects Summary */}
      {selectedEffects.length > 0 && (
        <div>
          <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
            Selected Effects ({selectedEffects.length})
          </h4>
          <div className="space-y-2">
            {selectedEffects.map((effectName, index) => (
              <div
                key={index}
                className="flex items-center justify-between bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3"
              >
                <span className="text-sm font-medium text-amber-800 dark:text-amber-200">
                  {effectName}
                </span>
                <button
                  onClick={() =>
                    onEffectsChange(
                      selectedEffects.filter(name => name !== effectName)
                    )
                  }
                  className="text-amber-600 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-200"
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

export default EffectsTab;
