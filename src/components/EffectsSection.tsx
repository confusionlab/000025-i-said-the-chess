'use client';

import React, { useState, useCallback } from 'react';

interface Effect {
  id: string;
  name: string;
  trigger: {
    event: string;
    condition?: Record<string, unknown>;
  };
  commands: Array<{
    command: string;
    params?: Record<string, unknown>;
  }>;
  priority?: number;
}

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
  {
    value: 'RemoveAllCarriedObjects',
    label: 'Remove All Carried Objects',
    color: 'red',
  },
];

const EffectsSection: React.FC<EffectsSectionProps> = ({
  selectedEffects,
  onEffectsChange,
}) => {
  const [customEffect, setCustomEffect] = useState<Effect>({
    id: 'custom_effect',
    name: 'Custom Effect',
    trigger: { event: 'OnMove' },
    commands: [],
    priority: 10,
  });

  // const createEffect = useMutation(api.effects.create); // TODO: Implement effects API

  const handleCreateCustomEffect = async () => {
    if (!customEffect.trigger.event || customEffect.commands.length === 0) {
      alert('Please specify a trigger event and at least one command');
      return;
    }

    // TODO: Implement effects creation when API is available
    alert('Effects creation not yet implemented - API needs to be created');
  };

  const addCommand = useCallback((commandType: string) => {
    const newCommand = {
      command: commandType,
      params: {},
    };

    setCustomEffect(prev => ({
      ...prev,
      commands: [...prev.commands, newCommand],
    }));
  }, []);

  const removeCommand = useCallback((index: number) => {
    setCustomEffect(prev => ({
      ...prev,
      commands: prev.commands.filter((_, i) => i !== index),
    }));
  }, []);

  return (
    <div className="space-y-6">
      {/* Custom Effects Section */}
      <div>
        <h4 className="mb-4 text-lg font-medium text-gray-900">
          Create Custom Effect
        </h4>
        <p className="mb-4 text-sm text-gray-600">
          Build custom effects using the available triggers and operations.
        </p>

        <div className="space-y-4 rounded-lg bg-gray-50 p-6">
          {/* Trigger Selection */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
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
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-stone-500"
            >
              {AVAILABLE_TRIGGERS.map(trigger => (
                <option key={trigger.value} value={trigger.value}>
                  {trigger.label}
                </option>
              ))}
            </select>
          </div>

          {/* Commands */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">
                Effect Commands
              </label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_OPERATIONS.map(operation => (
                  <button
                    key={operation.value}
                    onClick={() => addCommand(operation.value)}
                    className={`rounded px-2 py-1 text-xs hover:opacity-80 ${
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

            {customEffect.commands.length === 0 ? (
              <div className="py-8 text-center text-gray-500">
                <p className="text-sm">No commands added yet</p>
                <p className="mt-1 text-xs">
                  Add commands to define what happens when the trigger fires
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {customEffect.commands.map((command, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 rounded border border-gray-200 bg-white p-3"
                  >
                    <span className="text-sm font-medium text-gray-700">
                      {index + 1}.
                    </span>
                    <span className="rounded bg-gray-100 px-2 py-1 font-mono text-sm">
                      {command.command}
                    </span>
                    <span className="flex-1 text-xs text-gray-500">
                      {command.params
                        ? JSON.stringify(command.params)
                        : 'No parameters'}
                    </span>
                    <button
                      onClick={() => removeCommand(index)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <svg
                        className="h-4 w-4"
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
            <label className="mb-2 block text-sm font-medium text-gray-700">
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
              className="w-32 rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-stone-500"
              min="1"
              max="100"
            />
          </div>

          {/* Create Button */}
          <button
            onClick={handleCreateCustomEffect}
            disabled={customEffect.commands.length === 0}
            className="w-full rounded-lg bg-stone-600 px-4 py-2 font-medium text-white transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            Create Custom Effect
          </button>
        </div>
      </div>

      {/* Selected Effects Summary */}
      {selectedEffects.length > 0 && (
        <div>
          <h4 className="mb-3 text-lg font-medium text-gray-900">
            Selected Effects ({selectedEffects.length})
          </h4>
          <div className="space-y-2">
            {selectedEffects.map((effectName, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-lg border border-stone-200 bg-stone-50 p-3"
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
                  className="text-stone-600 hover:text-stone-800"
                >
                  <svg
                    className="h-4 w-4"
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
