'use client';

import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import PiecesLibraryDrawer from './PiecesLibraryDrawer';
import {
  CaptureRestrictionRule,
  CaptureRestrictionCondition,
  CaptureBlock,
} from '@/lib/captureRestrictions';
import { Id } from '@/convex/_generated/dataModel';

interface PieceType {
  _id: Id<'piece_types'>;
  name: string;
  movement: {
    baseMovement: {
      pattern: number[][];
      infiniteRays: boolean[];
      canJump: boolean;
    };
    specialFirstMovement?: {
      pattern: number[][];
      infiniteRays: boolean[];
      canJump: boolean;
    };
    specialCaptureMovement?: {
      pattern: number[][];
      infiniteRays: boolean[];
      canJump: boolean;
    };
  };
  art_asset_id?: Id<'assets'>;
  effects?: Array<{
    id: string;
    name: string;
    trigger: {
      event: string;
      when?: any;
    };
    commands: Array<{
      command: string;
      params?: any;
    }>;
    priority?: number;
  }>;
  is_king: boolean;
  is_object_piece: boolean;
  can_promote?: boolean;
  promotion_options?: Id<'piece_types'>[];
  tags?: string[];
  metadata?: Record<string, unknown>;
}

interface CaptureRestrictionsSectionProps {
  captureBlock?: CaptureBlock;
  onCaptureBlockChange: (captureBlock: CaptureBlock | undefined) => void;
  availablePieceTypes: PieceType[];
}

const CaptureRestrictionsSection: React.FC<CaptureRestrictionsSectionProps> = ({
  captureBlock,
  onCaptureBlockChange,
  availablePieceTypes,
}) => {
  const [showAddRule, setShowAddRule] = useState(false);
  const [newRule, setNewRule] = useState<Partial<CaptureRestrictionRule>>({
    subject: 'attacker',
    opponentPieceType: 'all',
    condition: {
      hasCarriedObject: { pieceTypeId: '' },
    },
  });

  // State for pieces library drawer
  const [showPiecesDrawer, setShowPiecesDrawer] = useState(false);
  const [drawerContext, setDrawerContext] = useState<{
    ruleIndex: number;
    conditionType: 'hasAnyOfObjects' | 'doesntHaveAnyOfObjects';
  } | null>(null);

  const addRule = () => {
    if (!newRule.condition || !newRule.subject || !newRule.opponentPieceType) {
      return;
    }

    const rule: CaptureRestrictionRule = {
      condition: newRule.condition as CaptureRestrictionCondition,
      subject: newRule.subject as 'attacker' | 'defender',
      opponentPieceType: newRule.opponentPieceType,
    };

    const updatedCaptureBlock: CaptureBlock = {
      blockRules: [...(captureBlock?.blockRules || []), rule],
    };

    console.log('🔍 [CAPTURE RESTRICTIONS UI] Adding rule:', rule);
    console.log(
      '🔍 [CAPTURE RESTRICTIONS UI] Updated capture block:',
      updatedCaptureBlock
    );
    onCaptureBlockChange(updatedCaptureBlock);
    setNewRule({
      subject: 'attacker',
      opponentPieceType: 'all',
      condition: {
        hasCarriedObject: { pieceTypeId: '' },
      },
    });
    setShowAddRule(false);
  };

  const removeRule = (index: number) => {
    if (!captureBlock) return;

    const updatedBlockRules = captureBlock.blockRules.filter(
      (_, i) => i !== index
    );
    const updatedCaptureBlock =
      updatedBlockRules.length > 0
        ? { blockRules: updatedBlockRules }
        : undefined;

    console.log('🔍 [CAPTURE RESTRICTIONS UI] Removing rule at index:', index);
    console.log(
      '🔍 [CAPTURE RESTRICTIONS UI] Updated capture block:',
      updatedCaptureBlock
    );
    onCaptureBlockChange(updatedCaptureBlock);
  };

  const updateRuleCondition = (
    index: number,
    condition: CaptureRestrictionCondition
  ) => {
    if (!captureBlock) return;

    const updatedBlockRules = [...captureBlock.blockRules];
    updatedBlockRules[index] = {
      ...updatedBlockRules[index],
      condition,
    } as CaptureRestrictionRule;

    onCaptureBlockChange({ blockRules: updatedBlockRules });
  };

  const updateRuleSubject = (
    index: number,
    subject: 'attacker' | 'defender'
  ) => {
    if (!captureBlock) return;

    const updatedBlockRules = [...captureBlock.blockRules];
    updatedBlockRules[index] = {
      ...updatedBlockRules[index],
      subject,
    } as CaptureRestrictionRule;

    onCaptureBlockChange({ blockRules: updatedBlockRules });
  };

  const updateRuleOpponentType = (index: number, opponentPieceType: string) => {
    if (!captureBlock) return;

    const updatedBlockRules = [...captureBlock.blockRules];
    updatedBlockRules[index] = {
      ...updatedBlockRules[index],
      opponentPieceType,
    } as CaptureRestrictionRule;

    onCaptureBlockChange({ blockRules: updatedBlockRules });
  };

  const getPieceName = (pieceTypeId: string): string => {
    const piece = availablePieceTypes.find(p => p._id === pieceTypeId);
    return piece ? piece.name : pieceTypeId;
  };

  const getConditionDescription = (
    condition: CaptureRestrictionCondition
  ): string => {
    if ('hasCarriedObject' in condition) {
      return `Has ${getPieceName(condition.hasCarriedObject.pieceTypeId)}`;
    }
    if ('hasAnyOfObjects' in condition) {
      return `Has any of: ${condition.hasAnyOfObjects.pieceTypeIds.map(id => getPieceName(id)).join(', ')}`;
    }
    if ('lacksCarriedObject' in condition) {
      return `Lacks ${getPieceName(condition.lacksCarriedObject.pieceTypeId)}`;
    }
    if ('hasMoreThanNumberOfCarriedObjects' in condition) {
      return `Has more than ${condition.hasMoreThanNumberOfCarriedObjects.number} ${getPieceName(condition.hasMoreThanNumberOfCarriedObjects.pieceTypeId)}`;
    }
    if ('doesntHaveMoreThanNumberOfObjects' in condition) {
      return `Doesn't have more than ${condition.doesntHaveMoreThanNumberOfObjects.number} ${getPieceName(condition.doesntHaveMoreThanNumberOfObjects.pieceTypeId)}`;
    }
    if ('doesntHaveAnyOfObjects' in condition) {
      return `Doesn't have any of: ${condition.doesntHaveAnyOfObjects.pieceTypeIds.map(id => getPieceName(id)).join(', ')}`;
    }
    return 'Unknown condition';
  };

  const getSubjectDescription = (subject: 'attacker' | 'defender'): string => {
    return subject === 'attacker' ? 'Attacker' : 'Defender';
  };

  const getOpponentTypeDescription = (opponentPieceType: string): string => {
    switch (opponentPieceType) {
      case 'all':
        return 'Any piece';
      case 'all_player_pieces':
        return 'Any player piece';
      case 'all_object_pieces':
        return 'Any object piece';
      default:
        return getPieceName(opponentPieceType);
    }
  };

  const openPiecesDrawer = (
    ruleIndex: number,
    conditionType: 'hasAnyOfObjects' | 'doesntHaveAnyOfObjects'
  ) => {
    setDrawerContext({ ruleIndex, conditionType });
    setShowPiecesDrawer(true);
  };

  const handlePiecesSelection = (selectedPieceIds: Id<'piece_types'>[]) => {
    if (!drawerContext || !captureBlock) return;

    const { ruleIndex, conditionType } = drawerContext;
    let newCondition: CaptureRestrictionCondition;

    if (conditionType === 'hasAnyOfObjects') {
      newCondition = {
        hasAnyOfObjects: { pieceTypeIds: selectedPieceIds },
      };
    } else {
      newCondition = {
        doesntHaveAnyOfObjects: { pieceTypeIds: selectedPieceIds },
      };
    }

    updateRuleCondition(ruleIndex, newCondition);
    setShowPiecesDrawer(false);
    setDrawerContext(null);
  };

  const getSelectedPiecesForCondition = (
    condition: CaptureRestrictionCondition
  ): Id<'piece_types'>[] => {
    if ('hasAnyOfObjects' in condition) {
      return condition.hasAnyOfObjects.pieceTypeIds as Id<'piece_types'>[];
    }
    if ('doesntHaveAnyOfObjects' in condition) {
      return condition.doesntHaveAnyOfObjects
        .pieceTypeIds as Id<'piece_types'>[];
    }
    return [];
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Capture Restrictions</h3>
        <Button
          onClick={() => setShowAddRule(true)}
          variant="outline"
          size="sm"
        >
          Add Rule
        </Button>
      </div>

      {captureBlock?.blockRules.map((rule, index) => (
        <Card key={index} className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                {getSubjectDescription(rule.subject)}
              </Badge>
              <Badge variant="outline">
                {getOpponentTypeDescription(rule.opponentPieceType)}
              </Badge>
            </div>
            <Button
              onClick={() => removeRule(index)}
              variant="ghost"
              size="sm"
              className="text-red-600 hover:text-red-700"
            >
              Remove
            </Button>
          </div>

          <div className="text-sm text-gray-600 mb-3">
            Block capture when{' '}
            {getSubjectDescription(rule.subject).toLowerCase()}{' '}
            {getConditionDescription(rule.condition)}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label className="text-xs">Subject</Label>
              <select
                value={rule.subject}
                onChange={e =>
                  updateRuleSubject(
                    index,
                    e.target.value as 'attacker' | 'defender'
                  )
                }
                className="w-full p-1 border rounded text-sm"
              >
                <option value="attacker">Attacker</option>
                <option value="defender">Defender</option>
              </select>
            </div>

            <div>
              <Label className="text-xs">Opponent Type</Label>
              <select
                value={rule.opponentPieceType}
                onChange={e => updateRuleOpponentType(index, e.target.value)}
                className="w-full p-1 border rounded text-sm"
              >
                <option value="all">Any piece</option>
                <option value="all_player_pieces">Any player piece</option>
                <option value="all_object_pieces">Any object piece</option>
                {availablePieceTypes.map(piece => (
                  <option key={piece._id} value={piece._id}>
                    {piece.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label className="text-xs">Condition Type</Label>
              <select
                value={Object.keys(rule.condition)[0]}
                onChange={e => {
                  const conditionType = e.target.value;
                  const currentCondition = rule.condition as any;
                  let newCondition: CaptureRestrictionCondition;

                  switch (conditionType) {
                    case 'hasCarriedObject':
                      newCondition = {
                        hasCarriedObject: {
                          pieceTypeId:
                            currentCondition.hasCarriedObject?.pieceTypeId ||
                            currentCondition.lacksCarriedObject?.pieceTypeId ||
                            currentCondition.hasMoreThanNumberOfCarriedObjects
                              ?.pieceTypeId ||
                            currentCondition.doesntHaveMoreThanNumberOfObjects
                              ?.pieceTypeId ||
                            '',
                        },
                      };
                      break;
                    case 'hasMoreThanNumberOfCarriedObjects':
                      newCondition = {
                        hasMoreThanNumberOfCarriedObjects: {
                          pieceTypeId:
                            currentCondition.hasCarriedObject?.pieceTypeId ||
                            currentCondition.lacksCarriedObject?.pieceTypeId ||
                            currentCondition.hasMoreThanNumberOfCarriedObjects
                              ?.pieceTypeId ||
                            currentCondition.doesntHaveMoreThanNumberOfObjects
                              ?.pieceTypeId ||
                            '',
                          number:
                            currentCondition.hasMoreThanNumberOfCarriedObjects
                              ?.number || 1,
                        },
                      };
                      break;
                    case 'hasAnyOfObjects':
                      newCondition = {
                        hasAnyOfObjects: {
                          pieceTypeIds:
                            currentCondition.hasAnyOfObjects?.pieceTypeIds ||
                            currentCondition.doesntHaveAnyOfObjects
                              ?.pieceTypeIds ||
                            [],
                        },
                      };
                      break;
                    case 'lacksCarriedObject':
                      newCondition = {
                        lacksCarriedObject: {
                          pieceTypeId:
                            currentCondition.hasCarriedObject?.pieceTypeId ||
                            currentCondition.lacksCarriedObject?.pieceTypeId ||
                            currentCondition.hasMoreThanNumberOfCarriedObjects
                              ?.pieceTypeId ||
                            currentCondition.doesntHaveMoreThanNumberOfObjects
                              ?.pieceTypeId ||
                            '',
                        },
                      };
                      break;
                    case 'doesntHaveMoreThanNumberOfObjects':
                      newCondition = {
                        doesntHaveMoreThanNumberOfObjects: {
                          pieceTypeId:
                            currentCondition.hasCarriedObject?.pieceTypeId ||
                            currentCondition.lacksCarriedObject?.pieceTypeId ||
                            currentCondition.hasMoreThanNumberOfCarriedObjects
                              ?.pieceTypeId ||
                            currentCondition.doesntHaveMoreThanNumberOfObjects
                              ?.pieceTypeId ||
                            '',
                          number:
                            currentCondition.doesntHaveMoreThanNumberOfObjects
                              ?.number || 1,
                        },
                      };
                      break;
                    case 'doesntHaveAnyOfObjects':
                      newCondition = {
                        doesntHaveAnyOfObjects: {
                          pieceTypeIds:
                            currentCondition.hasAnyOfObjects?.pieceTypeIds ||
                            currentCondition.doesntHaveAnyOfObjects
                              ?.pieceTypeIds ||
                            [],
                        },
                      };
                      break;
                    default:
                      return;
                  }

                  updateRuleCondition(index, newCondition);
                }}
                className="w-full p-1 border rounded text-sm"
              >
                <option value="hasCarriedObject">Has Object</option>
                <option value="hasMoreThanNumberOfCarriedObjects">
                  Has More Than # Number Of Objects
                </option>
                <option value="hasAnyOfObjects">Has Any Of Objects</option>
                <option value="lacksCarriedObject">Doesn't Have Object</option>
                <option value="doesntHaveMoreThanNumberOfObjects">
                  Doesn't Have More Than # Number Of Objects
                </option>
                <option value="doesntHaveAnyOfObjects">
                  Doesn't Have Any Of Objects
                </option>
              </select>
            </div>
          </div>

          {/* Condition-specific inputs */}
          <div className="mt-2">
            {(() => {
              const condition = rule.condition as any;
              const conditionType = Object.keys(condition)[0];

              if (conditionType === 'hasCarriedObject') {
                return (
                  <div key="hasCarriedObject">
                    <Label className="text-xs">Object Type</Label>
                    <select
                      value={condition.hasCarriedObject.pieceTypeId}
                      onChange={e => {
                        const newCondition = {
                          hasCarriedObject: { pieceTypeId: e.target.value },
                        };
                        updateRuleCondition(index, newCondition);
                      }}
                      className="w-full p-1 border rounded text-sm"
                    >
                      <option value="">Select object type</option>
                      {availablePieceTypes.map(piece => (
                        <option key={piece._id} value={piece._id}>
                          {piece.name}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              if (conditionType === 'hasAnyOfObjects') {
                const selectedPieces = getSelectedPiecesForCondition(condition);
                return (
                  <div key="hasAnyOfObjects">
                    <Label className="text-xs">Object Types</Label>
                    <div className="space-y-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          openPiecesDrawer(index, 'hasAnyOfObjects')
                        }
                        className="w-full justify-start text-sm"
                      >
                        {selectedPieces.length > 0
                          ? `${selectedPieces.length} piece${selectedPieces.length === 1 ? '' : 's'} selected`
                          : 'Select pieces...'}
                      </Button>
                      {selectedPieces.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {selectedPieces.map(pieceId => (
                            <Badge
                              key={pieceId}
                              variant="secondary"
                              className="text-xs"
                            >
                              {getPieceName(pieceId)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              if (conditionType === 'lacksCarriedObject') {
                return (
                  <div key="lacksCarriedObject">
                    <Label className="text-xs">Object Type</Label>
                    <select
                      value={condition.lacksCarriedObject.pieceTypeId}
                      onChange={e => {
                        const newCondition = {
                          lacksCarriedObject: { pieceTypeId: e.target.value },
                        };
                        updateRuleCondition(index, newCondition);
                      }}
                      className="w-full p-1 border rounded text-sm"
                    >
                      <option value="">Select object type</option>
                      {availablePieceTypes.map(piece => (
                        <option key={piece._id} value={piece._id}>
                          {piece.name}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              if (conditionType === 'hasMoreThanNumberOfCarriedObjects') {
                return (
                  <div
                    key="hasMoreThanNumberOfCarriedObjects"
                    className="grid grid-cols-2 gap-2"
                  >
                    <div>
                      <Label className="text-xs">Object Type</Label>
                      <select
                        value={
                          condition.hasMoreThanNumberOfCarriedObjects
                            .pieceTypeId
                        }
                        onChange={e => {
                          const newCondition = {
                            hasMoreThanNumberOfCarriedObjects: {
                              pieceTypeId: e.target.value,
                              number:
                                condition.hasMoreThanNumberOfCarriedObjects
                                  .number,
                            },
                          };
                          updateRuleCondition(index, newCondition);
                        }}
                        className="w-full p-1 border rounded text-sm"
                      >
                        <option value="">Select object type</option>
                        {availablePieceTypes.map(piece => (
                          <option key={piece._id} value={piece._id}>
                            {piece.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <Label className="text-xs">Number</Label>
                      <Input
                        type="number"
                        min="1"
                        value={
                          condition.hasMoreThanNumberOfCarriedObjects.number
                        }
                        onChange={e => {
                          const newCondition = {
                            hasMoreThanNumberOfCarriedObjects: {
                              pieceTypeId:
                                condition.hasMoreThanNumberOfCarriedObjects
                                  .pieceTypeId,
                              number: parseInt(e.target.value) || 1,
                            },
                          };
                          updateRuleCondition(index, newCondition);
                        }}
                        className="text-sm"
                      />
                    </div>
                  </div>
                );
              }

              if (conditionType === 'doesntHaveMoreThanNumberOfObjects') {
                return (
                  <div
                    key="doesntHaveMoreThanNumberOfObjects"
                    className="grid grid-cols-2 gap-2"
                  >
                    <div>
                      <Label className="text-xs">Object Type</Label>
                      <select
                        value={
                          condition.doesntHaveMoreThanNumberOfObjects
                            .pieceTypeId
                        }
                        onChange={e => {
                          const newCondition = {
                            doesntHaveMoreThanNumberOfObjects: {
                              pieceTypeId: e.target.value,
                              number:
                                condition.doesntHaveMoreThanNumberOfObjects
                                  .number,
                            },
                          };
                          updateRuleCondition(index, newCondition);
                        }}
                        className="w-full p-1 border rounded text-sm"
                      >
                        <option value="">Select object type</option>
                        {availablePieceTypes.map(piece => (
                          <option key={piece._id} value={piece._id}>
                            {piece.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <Label className="text-xs">Number</Label>
                      <Input
                        type="number"
                        min="1"
                        value={
                          condition.doesntHaveMoreThanNumberOfObjects.number
                        }
                        onChange={e => {
                          const newCondition = {
                            doesntHaveMoreThanNumberOfObjects: {
                              pieceTypeId:
                                condition.doesntHaveMoreThanNumberOfObjects
                                  .pieceTypeId,
                              number: parseInt(e.target.value) || 1,
                            },
                          };
                          updateRuleCondition(index, newCondition);
                        }}
                        className="text-sm"
                      />
                    </div>
                  </div>
                );
              }

              if (conditionType === 'doesntHaveAnyOfObjects') {
                const selectedPieces = getSelectedPiecesForCondition(condition);
                return (
                  <div key="doesntHaveAnyOfObjects">
                    <Label className="text-xs">Object Types</Label>
                    <div className="space-y-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          openPiecesDrawer(index, 'doesntHaveAnyOfObjects')
                        }
                        className="w-full justify-start text-sm"
                      >
                        {selectedPieces.length > 0
                          ? `${selectedPieces.length} piece${selectedPieces.length === 1 ? '' : 's'} selected`
                          : 'Select pieces...'}
                      </Button>
                      {selectedPieces.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {selectedPieces.map(pieceId => (
                            <Badge
                              key={pieceId}
                              variant="secondary"
                              className="text-xs"
                            >
                              {getPieceName(pieceId)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              return null;
            })()}
          </div>
        </Card>
      ))}

      {showAddRule && (
        <Card className="p-4 border-dashed">
          <h4 className="font-medium mb-3">Add New Rule</h4>

          <div className="grid grid-cols-3 gap-2 mb-3">
            <div>
              <Label className="text-xs">Subject</Label>
              <select
                value={newRule.subject || 'attacker'}
                onChange={e =>
                  setNewRule(prev => ({
                    ...prev,
                    subject: e.target.value as 'attacker' | 'defender',
                  }))
                }
                className="w-full p-1 border rounded text-sm"
              >
                <option value="attacker">Attacker</option>
                <option value="defender">Defender</option>
              </select>
            </div>

            <div>
              <Label className="text-xs">Opponent Type</Label>
              <select
                value={newRule.opponentPieceType || 'all'}
                onChange={e =>
                  setNewRule(prev => ({
                    ...prev,
                    opponentPieceType: e.target.value,
                  }))
                }
                className="w-full p-1 border rounded text-sm"
              >
                <option value="all">Any piece</option>
                <option value="all_player_pieces">Any player piece</option>
                <option value="all_object_pieces">Any object piece</option>
                {availablePieceTypes.map(piece => (
                  <option key={piece._id} value={piece._id}>
                    {piece.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label className="text-xs">Condition Type</Label>
              <select
                value={
                  Object.keys(newRule.condition || {})[0] || 'hasCarriedObject'
                }
                onChange={e => {
                  const conditionType = e.target.value;
                  let newCondition: CaptureRestrictionCondition;

                  switch (conditionType) {
                    case 'hasCarriedObject':
                      newCondition = { hasCarriedObject: { pieceTypeId: '' } };
                      break;
                    case 'hasMoreThanNumberOfCarriedObjects':
                      newCondition = {
                        hasMoreThanNumberOfCarriedObjects: {
                          pieceTypeId: '',
                          number: 1,
                        },
                      };
                      break;
                    case 'hasAnyOfObjects':
                      newCondition = { hasAnyOfObjects: { pieceTypeIds: [] } };
                      break;
                    case 'lacksCarriedObject':
                      newCondition = {
                        lacksCarriedObject: { pieceTypeId: '' },
                      };
                      break;
                    case 'doesntHaveMoreThanNumberOfObjects':
                      newCondition = {
                        doesntHaveMoreThanNumberOfObjects: {
                          pieceTypeId: '',
                          number: 1,
                        },
                      };
                      break;
                    case 'doesntHaveAnyOfObjects':
                      newCondition = {
                        doesntHaveAnyOfObjects: { pieceTypeIds: [] },
                      };
                      break;
                    default:
                      return;
                  }

                  setNewRule(prev => ({ ...prev, condition: newCondition }));
                }}
                className="w-full p-1 border rounded text-sm"
              >
                <option value="hasCarriedObject">Has Object</option>
                <option value="hasMoreThanNumberOfCarriedObjects">
                  Has More Than # Number Of Objects
                </option>
                <option value="hasAnyOfObjects">Has Any Of Objects</option>
                <option value="lacksCarriedObject">Doesn't Have Object</option>
                <option value="doesntHaveMoreThanNumberOfObjects">
                  Doesn't Have More Than # Number Of Objects
                </option>
                <option value="doesntHaveAnyOfObjects">
                  Doesn't Have Any Of Objects
                </option>
              </select>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={addRule} size="sm">
              Add Rule
            </Button>
            <Button
              onClick={() => setShowAddRule(false)}
              variant="outline"
              size="sm"
            >
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {(!captureBlock || captureBlock.blockRules.length === 0) &&
        !showAddRule && (
          <div className="text-sm text-gray-500 text-center py-4">
            No capture restrictions configured
          </div>
        )}

      {/* Pieces Library Drawer */}
      {drawerContext && captureBlock && (
        <PiecesLibraryDrawer
          isOpen={showPiecesDrawer}
          onClose={() => {
            setShowPiecesDrawer(false);
            setDrawerContext(null);
          }}
          selectedPieces={getSelectedPiecesForCondition(
            captureBlock.blockRules[drawerContext.ruleIndex]?.condition || {
              hasCarriedObject: { pieceTypeId: '' },
            }
          )}
          onSelectionChange={handlePiecesSelection}
          title={`Select Object Types for ${drawerContext.conditionType === 'hasAnyOfObjects' ? 'Has Any Of Objects' : "Doesn't Have Any Of Objects"}`}
          description="Choose which object types this condition should check for."
        />
      )}
    </div>
  );
};

export default CaptureRestrictionsSection;
