'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { useGlobalPieceCache } from '@/hooks/useGlobalPieceCache';
import { NavHeader } from './NavHeader';
import PiecePropertySection from './PiecePropertySection';
import PieceNameDisplay from './shared/PieceNameDisplay';
import PieceImagesDisplay from './shared/PieceImagesDisplay';
import PieceCheckbox from './shared/PieceCheckbox';
import PieceTagsDisplay from './shared/PieceTagsDisplay';
import PieceMovementDisplay from './shared/PieceMovementDisplay';
import PieceSelectorButton from './PieceSelectorButton';
import {
  MultipleBlockRulesConfigurator,
  BlockRule,
} from './MultipleBlockRulesConfigurator';
import {
  MultipleEffectsConfigurator,
  EffectRule,
} from './MultipleEffectsConfigurator';
import AssetDrawer from './AssetDrawer';
import { Button } from './ui/button';

interface MovementPattern {
  pattern: number[][];
  infiniteRays: boolean[];
  canJump: boolean;
}

interface PieceMovement {
  baseMovement: MovementPattern;
  specialFirstMovement?: MovementPattern;
  specialCaptureMovement?: MovementPattern;
}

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
      condition?: any;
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

interface PieceBuilderProps {
  piece?: PieceType; // If provided, we're editing; if not, we're creating
  availableTags?: string[];
  onCancel?: () => void;
  onSave?: () => void;
  onDataChange?: (data: any) => void; // Callback to notify parent of data changes
  className?: string;
}

const PieceBuilder: React.FC<PieceBuilderProps> = ({
  piece,
  availableTags = [],
  onCancel,
  onSave,
  onDataChange,
  className = '',
}) => {
  // State for editing
  const [name, setName] = useState('');
  const [isKing, setIsKing] = useState(false);
  const [isObjectPiece, setIsObjectPiece] = useState(false);
  const [movement, setMovement] = useState<PieceMovement>({
    baseMovement: {
      pattern: Array(5)
        .fill(null)
        .map(() => Array(5).fill(0)),
      infiniteRays: Array(8).fill(false),
      canJump: false,
    },
  });
  const [effectTriggers, setEffectTriggers] = useState<string[]>([]);
  const [canPromote, setCanPromote] = useState(false);
  const [promotionOptions, setPromotionOptions] = useState<Id<'piece_types'>[]>(
    []
  );
  const [tags, setTags] = useState<string[]>([]);
  const [tempAssetId, setTempAssetId] = useState<Id<'assets'> | null>(null);
  const [blockRules, setBlockRules] = useState<BlockRule[]>([]);
  const [effectRules, setEffectRules] = useState<EffectRule[]>([]);
  const [showAssetDrawer, setShowAssetDrawer] = useState(false);
  const [hasLoadedInitialData, setHasLoadedInitialData] = useState(false);

  // Get pieces data for conversion logic - use cached data
  const { pieces } = useGlobalPieceCache();

  // Helper function to convert captureBlock back to multiple block rules
  const convertCaptureBlockToBlockRules = useCallback(
    (captureBlock: any): BlockRule[] => {
      if (!captureBlock?.blockRules || captureBlock.blockRules.length === 0) {
        return [];
      }

      return captureBlock.blockRules.map((rule: any, index: number) => {
        const condition = rule.condition as any;

        let convertedCondition = 'always';
        let selectedPiece: Id<'piece_types'>[] = [];
        let selectedPiecesMultiple: Id<'piece_types'>[] = [];
        let numberValue = '1';

        // If condition is undefined or null, treat as "always"
        if (!condition) {
          convertedCondition = 'always';
        } else {
          const conditionType = Object.keys(condition)[0];

          switch (conditionType) {
            case 'hasCarriedObject':
              convertedCondition = 'hasCarriedObject';
              selectedPiece = condition.hasCarriedObject.pieceTypeId
                ? [condition.hasCarriedObject.pieceTypeId]
                : [];
              break;
            case 'lacksCarriedObject':
              convertedCondition = 'lacksCarriedObject';
              selectedPiece = condition.lacksCarriedObject.pieceTypeId
                ? [condition.lacksCarriedObject.pieceTypeId]
                : [];
              break;
            case 'hasMoreThanNumberOfCarriedObjects':
              convertedCondition = 'hasMoreThanNumberOfCarriedObjects';
              selectedPiece = condition.hasMoreThanNumberOfCarriedObjects
                .pieceTypeId
                ? [condition.hasMoreThanNumberOfCarriedObjects.pieceTypeId]
                : [];
              numberValue = (
                condition.hasMoreThanNumberOfCarriedObjects.number || 1
              ).toString();
              break;
            case 'doesntHaveMoreThanNumberOfObjects':
              convertedCondition = 'doesntHaveMoreThanNumberOfObjects';
              selectedPiece = condition.doesntHaveMoreThanNumberOfObjects
                .pieceTypeId
                ? [condition.doesntHaveMoreThanNumberOfObjects.pieceTypeId]
                : [];
              numberValue = (
                condition.doesntHaveMoreThanNumberOfObjects.number || 1
              ).toString();
              break;
            case 'hasAnyOfObjects':
              convertedCondition = 'hasAnyOfObjects';
              selectedPiecesMultiple =
                condition.hasAnyOfObjects.pieceTypeIds || [];
              break;
            case 'doesntHaveAnyOfObjects':
              convertedCondition = 'doesntHaveAnyOfObjects';
              selectedPiecesMultiple =
                condition.doesntHaveAnyOfObjects.pieceTypeIds || [];
              break;
          }
        }

        // Extract blockPieces and selection type from opponentPieceType
        let selectedBlockPieces: Id<'piece_types'>[] = [];
        let selectedExceptPieces: Id<'piece_types'>[] = [];
        let blockSelectionType:
          | 'all'
          | 'all_player_pieces'
          | 'all_object_pieces'
          | 'specific' = 'specific';

        if (rule.opponentPieceType) {
          const opponentType = rule.opponentPieceType;
          blockSelectionType = opponentType.type;

          if (
            opponentType.type === 'specific' &&
            (opponentType.specificPieceTypeId ||
              opponentType.specificPieceTypeIds)
          ) {
            if (
              opponentType.specificPieceTypeIds &&
              opponentType.specificPieceTypeIds.length > 0
            ) {
              selectedBlockPieces = opponentType.specificPieceTypeIds;
            } else if (opponentType.specificPieceTypeId) {
              selectedBlockPieces = [opponentType.specificPieceTypeId];
            }
          }
          selectedExceptPieces = (opponentType.except ||
            []) as Id<'piece_types'>[];
        }

        return {
          id: `rule-${index + 1}`,
          conditionValue: convertedCondition,
          selectedPiece,
          selectedPiecesMultiple,
          numberValue,
          blockValue: (rule.subject || 'attacker') as string,
          selectedBlockPieces,
          selectedExceptPieces,
          blockSelectionType: (blockSelectionType || 'specific') as
            | 'all'
            | 'all_player_pieces'
            | 'all_object_pieces'
            | 'specific',
        };
      });
    },
    []
  );

  // Helper function to convert effects back to effect rules
  const convertEffectsToEffectRules = useCallback(
    (effects: any[]): EffectRule[] => {
      if (!effects || effects.length === 0) return [];

      return effects.map((effect, index) => {
        const trigger = effect.trigger || {};
        const commands = effect.commands || [];

        // Extract when value
        let whenValue = trigger.event || 'OnCaptured';
        let selectedWhenPieces: Id<'piece_types'>[] = [];
        let whenSelectionType:
          | 'all'
          | 'all_player_pieces'
          | 'all_object_pieces'
          | 'specific'
          | undefined = undefined;

        // Extract condition
        let conditionValue = 'always';
        let selectedPiece: Id<'piece_types'>[] = [];
        let selectedPiecesMultiple: Id<'piece_types'>[] = [];
        let numberValue = '1';

        if (trigger.condition) {
          const condition = { ...trigger.condition }; // Create a copy to modify

          // Extract targetPieceType if present (legacy format)
          if (condition.targetPieceType) {
            selectedWhenPieces = [condition.targetPieceType];
            whenSelectionType = 'specific';
            delete condition.targetPieceType;
          }

          // Extract from custom wrapper if present
          if (condition.custom && condition.custom.type === 'targetPieceIn') {
            selectedWhenPieces = condition.custom.pieceTypeIds || [];
            whenSelectionType = 'specific';
            delete condition.custom;
          } else if (
            condition.custom &&
            (condition.custom.type === 'all' ||
              condition.custom.type === 'all_player_pieces' ||
              condition.custom.type === 'all_object_pieces')
          ) {
            // Handle bulk selection types
            whenSelectionType = condition.custom.type;
            selectedWhenPieces = []; // No specific pieces, using bulk type
            delete condition.custom;
          } else if (
            condition.custom &&
            condition.custom.type === 'and' &&
            condition.custom.conditions
          ) {
            // Handle custom 'and' wrapper - extract targetPieceType from conditions
            const conditions = condition.custom.conditions;
            const targetPieceCondition = conditions.find(
              (c: any) => c.targetPieceType
            );
            if (targetPieceCondition) {
              selectedWhenPieces = [targetPieceCondition.targetPieceType];
              // Remove the targetPieceType condition and keep the rest
              const remainingConditions = conditions.filter(
                (c: any) => !c.targetPieceType
              );
              if (remainingConditions.length === 1) {
                delete condition.custom;
                Object.assign(condition, remainingConditions[0]);
              } else if (remainingConditions.length > 1) {
                condition.custom = {
                  type: 'and',
                  conditions: remainingConditions,
                };
              } else {
                // No remaining conditions, set to always
                conditionValue = 'always';
                return {
                  id: `effect-${index + 1}`,
                  whenValue,
                  selectedWhenPieces,
                  whenSelectionType,
                  conditionValue,
                  selectedPiece,
                  selectedPiecesMultiple,
                  numberValue,
                  thenValue: 'TransformPiece',
                  selectedThenPiece: [],
                  targetSquareFile: 'a',
                  targetSquareRank: '1',
                };
              }
            }
          }

          // Check if condition has any keys left after processing
          const conditionKeys = Object.keys(condition);
          if (conditionKeys.length > 0) {
            const conditionType = conditionKeys[0];

            switch (conditionType) {
              case 'hasCarriedObject':
                conditionValue = 'hasCarriedObject';
                selectedPiece = condition.hasCarriedObject.pieceTypeId
                  ? [condition.hasCarriedObject.pieceTypeId]
                  : [];
                break;
              case 'lacksCarriedObject':
                conditionValue = 'lacksCarriedObject';
                selectedPiece = condition.lacksCarriedObject.pieceTypeId
                  ? [condition.lacksCarriedObject.pieceTypeId]
                  : [];
                break;
              case 'hasMoreThanNumberOfCarriedObjects':
                conditionValue = 'hasMoreThanNumberOfCarriedObjects';
                selectedPiece = condition.hasMoreThanNumberOfCarriedObjects
                  .pieceTypeId
                  ? [condition.hasMoreThanNumberOfCarriedObjects.pieceTypeId]
                  : [];
                numberValue = (
                  condition.hasMoreThanNumberOfCarriedObjects.number || 1
                ).toString();
                break;
              case 'doesntHaveMoreThanNumberOfObjects':
                conditionValue = 'doesntHaveMoreThanNumberOfObjects';
                selectedPiece = condition.doesntHaveMoreThanNumberOfObjects
                  .pieceTypeId
                  ? [condition.doesntHaveMoreThanNumberOfObjects.pieceTypeId]
                  : [];
                numberValue = (
                  condition.doesntHaveMoreThanNumberOfObjects.number || 1
                ).toString();
                break;
              case 'hasAnyOfObjects':
                conditionValue = 'hasAnyOfObjects';
                selectedPiecesMultiple =
                  condition.hasAnyOfObjects.pieceTypeIds || [];
                break;
              case 'doesntHaveAnyOfObjects':
                conditionValue = 'doesntHaveAnyOfObjects';
                selectedPiecesMultiple =
                  condition.doesntHaveAnyOfObjects.pieceTypeIds || [];
                break;
            }
          }
        }

        // Extract then value and piece
        let thenValue = 'TransformPiece';
        let selectedThenPiece: Id<'piece_types'>[] = [];
        let targetSquareFile = 'a';
        let targetSquareRank = '1';

        if (commands.length > 0) {
          const command = commands[0];
          thenValue = command.command || 'TransformPiece';

          if (command.params) {
            if (command.params.newType) {
              selectedThenPiece = [command.params.newType];
            } else if (command.params.object) {
              selectedThenPiece = [command.params.object];
            }

            if (command.command === 'GoToSquare') {
              const rawDestination =
                (typeof command.params.destination === 'string' &&
                  command.params.destination) ||
                (typeof command.params.square === 'string' &&
                  command.params.square) ||
                (command.params.file !== undefined ||
                command.params.rank !== undefined
                  ? `${command.params.file || ''}${command.params.rank || ''}`
                  : '');
              const destinationMatch = rawDestination
                .toString()
                .trim()
                .toLowerCase()
                .match(/^([a-l])(1[0-2]|[1-9])$/);

              if (destinationMatch) {
                targetSquareFile = destinationMatch[1] || 'a';
                targetSquareRank = destinationMatch[2] || '1';
              }
            }
          }
        }

        return {
          id: `effect-${index + 1}`,
          whenValue,
          selectedWhenPieces,
          whenSelectionType,
          conditionValue,
          selectedPiece,
          selectedPiecesMultiple,
          numberValue,
          thenValue,
          selectedThenPiece,
          targetSquareFile,
          targetSquareRank,
        };
      });
    },
    []
  );

  // Update blockRules and effectRules when piece data changes (only once per piece)
  useEffect(() => {
    if (piece && !hasLoadedInitialData) {
      if (piece.metadata?.['captureBlock']) {
        const convertedRules = convertCaptureBlockToBlockRules(
          piece.metadata['captureBlock']
        );
        setBlockRules(convertedRules);
      } else {
        // Piece exists but has no captureBlock metadata - set empty rules
        setBlockRules([]);
      }

      // Handle effects
      if (piece.effects && piece.effects.length > 0) {
        const convertedEffectRules = convertEffectsToEffectRules(piece.effects);
        setEffectRules(convertedEffectRules);
      } else {
        // Piece exists but has no effects - set empty rules
        setEffectRules([]);
      }

      setHasLoadedInitialData(true);
    } else if (!piece) {
      // Reset when no piece is selected
      setHasLoadedInitialData(false);
      setBlockRules([]);
      setEffectRules([]);
    }
  }, [
    piece,
    convertCaptureBlockToBlockRules,
    convertEffectsToEffectRules,
    hasLoadedInitialData,
  ]);

  // Initialize form state from piece data or defaults
  const formState = useMemo(() => {
    if (piece) {
      // Load from existing piece
      const movementData = piece.movement;
      let normalizedMovement;

      if (movementData.baseMovement) {
        // New schema format
        normalizedMovement = {
          baseMovement: {
            pattern: movementData.baseMovement.pattern,
            infiniteRays: Array.isArray(movementData.baseMovement.infiniteRays)
              ? movementData.baseMovement.infiniteRays
              : Array(8).fill(movementData.baseMovement.infiniteRays),
            canJump: movementData.baseMovement.canJump,
          },
          specialFirstMovement: movementData.specialFirstMovement
            ? {
                pattern: movementData.specialFirstMovement.pattern,
                infiniteRays: Array.isArray(
                  movementData.specialFirstMovement.infiniteRays
                )
                  ? movementData.specialFirstMovement.infiniteRays
                  : Array(8).fill(
                      movementData.specialFirstMovement.infiniteRays
                    ),
                canJump: movementData.specialFirstMovement.canJump,
              }
            : undefined,
          specialCaptureMovement: movementData.specialCaptureMovement
            ? {
                pattern: movementData.specialCaptureMovement.pattern,
                infiniteRays: Array.isArray(
                  movementData.specialCaptureMovement.infiniteRays
                )
                  ? movementData.specialCaptureMovement.infiniteRays
                  : Array(8).fill(
                      movementData.specialCaptureMovement.infiniteRays
                    ),
                canJump: movementData.specialCaptureMovement.canJump,
              }
            : undefined,
        };
      } else {
        // Old schema format - migrate to new format
        const infiniteRaysArray = Array.isArray(
          (movementData as any).infiniteRays
        )
          ? (movementData as any).infiniteRays
          : Array(8).fill((movementData as any).infiniteRays);

        normalizedMovement = {
          baseMovement: {
            pattern: (movementData as any).pattern,
            infiniteRays: infiniteRaysArray,
            canJump: (movementData as any).canJump,
          },
          specialFirstMovement: (movementData as any).firstMove
            ? {
                pattern: (movementData as any).firstMove,
                infiniteRays: Array(8).fill(false),
                canJump: false,
              }
            : undefined,
          specialCaptureMovement: (movementData as any).captureMove
            ? {
                pattern: (movementData as any).captureMove,
                infiniteRays: Array(8).fill(false),
                canJump: false,
              }
            : undefined,
        };
      }

      return {
        name: piece.name,
        isKing: piece.is_king,
        isObjectPiece: piece.is_object_piece,
        movement: normalizedMovement,
        effectTriggers: piece.effects?.map(e => e.name) || [],
        promotionOptions: piece.promotion_options || [],
        tags: piece.tags || [],
      };
    } else {
      // Default values for new piece
      return {
        name: '',
        isKing: false,
        isObjectPiece: false,
        movement: {
          baseMovement: {
            pattern: Array(5)
              .fill(null)
              .map(() => Array(5).fill(0)),
            infiniteRays: Array(8).fill(false),
            canJump: false,
          },
        },
        effectTriggers: [],
        promotionOptions: [],
        tags: [],
      };
    }
  }, [piece]);

  // Initialize state from computed form state
  useEffect(() => {
    setName(formState.name);
    setIsKing(formState.isKing);
    setIsObjectPiece(formState.isObjectPiece);
    setMovement(formState.movement);
    setEffectTriggers(formState.effectTriggers);
    setPromotionOptions(formState.promotionOptions);
    // Auto-detect canPromote based on promotion options
    setCanPromote(formState.promotionOptions.length > 0);
    setTags(formState.tags);
  }, [formState]);

  // Clear promotion options when piece becomes a king
  useEffect(() => {
    if (isKing) {
      setPromotionOptions([]);
      setCanPromote(false);
    }
  }, [isKing]);

  // Clear movement and promotion options when piece becomes an object
  useEffect(() => {
    if (isObjectPiece) {
      // Clear promotion options
      setPromotionOptions([]);
      setCanPromote(false);

      // Reset movement to default empty pattern
      setMovement({
        baseMovement: {
          pattern: Array(5)
            .fill(null)
            .map(() => Array(5).fill(0)),
          infiniteRays: Array(8).fill(false),
          canJump: false,
        },
      });
    }
  }, [isObjectPiece]);

  // Pass all available tags - the tags component will handle filtering internally
  const availableTagsFiltered = availableTags || [];

  // Helper function to convert effect names to effect objects
  const convertEffectNamesToObjects = useCallback((_effectNames: string[]) => {
    // Effects functionality has been removed - return empty array
    return [];
  }, []);

  // Helper function to convert blockPieces to opponentPieceType
  const convertBlockPiecesToOpponentType = useCallback(
    (
      blockPieces: Id<'piece_types'>[],
      exceptPieces: Id<'piece_types'>[],
      selectionType:
        | 'all'
        | 'all_player_pieces'
        | 'all_object_pieces'
        | 'specific'
    ) => {
      // If we have multiple specific pieces, try to convert to a bulk selection
      let finalType = selectionType;

      console.log('convertBlockPiecesToOpponentType input:', {
        blockPieces,
        exceptPieces,
        selectionType,
        piecesCount: pieces?.length || 0,
      });

      if (selectionType === 'specific' && blockPieces.length > 0) {
        // Get all pieces to check if we can convert to bulk selection
        const allPieces = pieces || [];

        if (blockPieces.length === allPieces.length) {
          // All pieces selected
          finalType = 'all';
        } else {
          // Check if all selected pieces are player pieces
          const selectedPiecesData = allPieces.filter(piece =>
            blockPieces.includes(piece._id)
          );
          const allPlayerPieces = allPieces.filter(
            piece => !piece.is_object_piece
          );
          const allObjectPieces = allPieces.filter(
            piece => piece.is_object_piece
          );

          console.log('Checking bulk selection conversion:', {
            selectedPiecesData: selectedPiecesData.map(p => ({
              id: p._id,
              name: p.name,
              is_object_piece: p.is_object_piece,
            })),
            allPlayerPieces: allPlayerPieces.length,
            allObjectPieces: allObjectPieces.length,
            selectedCount: selectedPiecesData.length,
          });

          if (
            selectedPiecesData.length === allPlayerPieces.length &&
            selectedPiecesData.every(piece => !piece.is_object_piece)
          ) {
            // All player pieces selected
            console.log('Converting to all_player_pieces');
            finalType = 'all_player_pieces';
          } else if (
            selectedPiecesData.length === allObjectPieces.length &&
            selectedPiecesData.every(piece => piece.is_object_piece)
          ) {
            // All object pieces selected
            console.log('Converting to all_object_pieces');
            finalType = 'all_object_pieces';
          } else {
            // Multiple specific pieces that don't form a bulk selection
            // Keep as specific with multiple pieces
            console.log(
              'Keeping as specific with multiple pieces:',
              blockPieces
            );
          }
        }
      }

      const result = {
        type: finalType,
        ...(finalType === 'specific' &&
          blockPieces.length === 1 && { specificPieceTypeId: blockPieces[0] }),
        ...(finalType === 'specific' &&
          blockPieces.length > 1 && { specificPieceTypeIds: blockPieces }),
        ...(exceptPieces.length > 0 && { except: exceptPieces }),
      };

      console.log('convertBlockPiecesToOpponentType output:', result);
      return result;
    },
    [pieces]
  );

  // Helper function to convert block rules to captureBlock format
  const convertBlockRulesToCaptureBlock = useCallback(
    (blockRules: BlockRule[]) => {
      if (blockRules.length === 0) return undefined;

      return {
        blockRules: blockRules.map(rule => {
          // Convert condition
          let condition: any = undefined;
          switch (rule.conditionValue) {
            case 'always':
              condition = undefined; // No condition when always
              break;
            case 'hasCarriedObject':
              condition = {
                hasCarriedObject: { pieceTypeId: rule.selectedPiece[0] || '' },
              };
              break;
            case 'lacksCarriedObject':
              condition = {
                lacksCarriedObject: {
                  pieceTypeId: rule.selectedPiece[0] || '',
                },
              };
              break;
            case 'hasMoreThanNumberOfCarriedObjects':
              condition = {
                hasMoreThanNumberOfCarriedObjects: {
                  pieceTypeId: rule.selectedPiece[0] || '',
                  number: parseInt(rule.numberValue) || 1,
                },
              };
              break;
            case 'doesntHaveMoreThanNumberOfObjects':
              condition = {
                doesntHaveMoreThanNumberOfObjects: {
                  pieceTypeId: rule.selectedPiece[0] || '',
                  number: parseInt(rule.numberValue) || 1,
                },
              };
              break;
            case 'hasAnyOfObjects':
              condition = {
                hasAnyOfObjects: { pieceTypeIds: rule.selectedPiecesMultiple },
              };
              break;
            case 'doesntHaveAnyOfObjects':
              condition = {
                doesntHaveAnyOfObjects: {
                  pieceTypeIds: rule.selectedPiecesMultiple,
                },
              };
              break;
            default:
              condition = undefined;
          }

          // Convert block pieces
          const opponentPieceType = convertBlockPiecesToOpponentType(
            rule.selectedBlockPieces,
            rule.selectedExceptPieces,
            rule.blockSelectionType || 'specific'
          );

          return {
            condition,
            subject: rule.blockValue as 'attacker' | 'defender',
            opponentPieceType,
          };
        }),
      };
    },
    [convertBlockPiecesToOpponentType]
  );

  // Helper function to convert effect rules to effects format
  const convertEffectRulesToEffects = useCallback(
    (effectRules: EffectRule[]) => {
      if (effectRules.length === 0) return [];

      return effectRules.map((rule, index) => {
        const normalizedFile =
          (rule.targetSquareFile || 'a')
            .toString()
            .trim()
            .toLowerCase()
            .replace(/[^a-z]/g, '')[0] || 'a';
        const fileCharCode = Math.max(
          'a'.charCodeAt(0),
          Math.min('l'.charCodeAt(0), normalizedFile.charCodeAt(0))
        );
        const destinationFile = String.fromCharCode(fileCharCode);
        const parsedRank = parseInt(rule.targetSquareRank || '1', 10);
        const destinationRank = Math.max(
          1,
          Math.min(12, Number.isNaN(parsedRank) ? 1 : parsedRank)
        );

        // Build trigger
        let trigger: any = {
          event: rule.whenValue,
        };

        // Add when pieces selection based on event type
        let whenCondition: Record<string, unknown> | null = null;
        const isCaptureEvent =
          rule.whenValue === 'OnCaptured' || rule.whenValue === 'OnCapture';
        if (isCaptureEvent) {
          // Check if we have a bulk selection type
          if (
            rule.whenSelectionType === 'all' ||
            rule.whenSelectionType === 'all_player_pieces' ||
            rule.whenSelectionType === 'all_object_pieces'
          ) {
            whenCondition = {
              custom: {
                type: rule.whenSelectionType,
              },
            };
          } else if (rule.selectedWhenPieces.length > 0) {
            // Specific piece(s) selected
            if (rule.selectedWhenPieces.length === 1) {
              whenCondition = {
                targetPieceType: rule.selectedWhenPieces[0],
              };
            } else {
              whenCondition = {
                custom: {
                  type: 'targetPieceIn',
                  pieceTypeIds: rule.selectedWhenPieces,
                },
              };
            }
          }
        }

        // Build additional condition if selected
        let condition: Record<string, unknown> | null = null;
        if (rule.conditionValue !== 'always') {
          switch (rule.conditionValue) {
            case 'hasCarriedObject':
              condition = {
                hasCarriedObject: { pieceTypeId: rule.selectedPiece[0] || '' },
              };
              break;
            case 'lacksCarriedObject':
              condition = {
                lacksCarriedObject: {
                  pieceTypeId: rule.selectedPiece[0] || '',
                },
              };
              break;
            case 'hasMoreThanNumberOfCarriedObjects':
              condition = {
                hasMoreThanNumberOfCarriedObjects: {
                  pieceTypeId: rule.selectedPiece[0] || '',
                  number: parseInt(rule.numberValue) || 1,
                },
              };
              break;
            case 'doesntHaveMoreThanNumberOfObjects':
              condition = {
                doesntHaveMoreThanNumberOfObjects: {
                  pieceTypeId: rule.selectedPiece[0] || '',
                  number: parseInt(rule.numberValue) || 1,
                },
              };
              break;
            case 'hasAnyOfObjects':
              condition = {
                hasAnyOfObjects: { pieceTypeIds: rule.selectedPiecesMultiple },
              };
              break;
            case 'doesntHaveAnyOfObjects':
              condition = {
                doesntHaveAnyOfObjects: {
                  pieceTypeIds: rule.selectedPiecesMultiple,
                },
              };
              break;
          }
        }

        const combinedConditions = [whenCondition, condition].filter(Boolean);
        if (combinedConditions.length === 1) {
          trigger.condition = combinedConditions[0];
        } else if (combinedConditions.length > 1) {
          trigger.condition = {
            custom: {
              type: 'and',
              conditions: combinedConditions,
            },
          };
        }

        // Build commands
        let commands: any[] = [];
        switch (rule.thenValue) {
          case 'TransformPiece':
            commands.push({
              command: 'TransformPiece',
              params: {
                piece: 'source_piece',
                newType: rule.selectedThenPiece[0] || '',
                preserveInstance: true,
              },
            });
            break;
          case 'GoToSquare':
            commands.push({
              command: 'GoToSquare',
              params: {
                piece: 'source_piece',
                destination: `${destinationFile}${destinationRank}`,
              },
            });
            break;
          case 'KillTheCapturer':
            commands.push({
              command: 'KillTheCapturer',
              params: {},
            });
            break;
          case 'AddCarriedObject':
            commands.push({
              command: 'AddCarriedObject',
              params: {
                object: rule.selectedThenPiece[0] || '',
                piece: 'source_piece',
                sourceSquare: 'capture_location',
              },
            });
            break;
          case 'RemoveCarriedObject':
            commands.push({
              command: 'RemoveCarriedObject',
              params: {
                object: rule.selectedThenPiece[0] || '',
                piece: 'source_piece',
              },
            });
            break;
          case 'RemoveAllCarriedObjects':
            commands.push({
              command: 'RemoveAllCarriedObjects',
              params: {
                piece: 'source_piece',
              },
            });
            break;
          case 'TransferCarriedObjectsToCapturer':
            commands.push({
              command: 'TransferCarriedObjectsToCapturer',
              params: {},
            });
            break;
          case 'SendMessage':
            commands.push({
              command: 'SendMessage',
              params: {
                message: 'Effect triggered!',
                toConsole: true,
              },
            });
            break;
        }

        return {
          id: `effect-${index + 1}`,
          name: `${rule.thenValue} Effect`,
          trigger,
          commands,
          priority: 100,
        };
      });
    },
    []
  );

  // Notify parent of data changes
  useEffect(() => {
    if (onDataChange) {
      console.log('Saving blockRules state:', blockRules);

      // Convert blockRules to captureBlock format
      const convertedCaptureBlock = convertBlockRulesToCaptureBlock(blockRules);

      const metadataToSave = {
        ...(convertedCaptureBlock && { captureBlock: convertedCaptureBlock }),
      };

      // Convert effectRules to effects format
      const convertedEffects = convertEffectRulesToEffects(effectRules);

      const pieceData = {
        name,
        is_king: isKing,
        is_object_piece: isObjectPiece,
        movement,
        effects: convertedEffects,
        can_promote: canPromote,
        promotion_options: promotionOptions,
        tags: tags,
        ...(tempAssetId ? { art_asset_id: tempAssetId } : {}),
        metadata: metadataToSave,
      };

      onDataChange(pieceData);
    }
  }, [
    name,
    isKing,
    isObjectPiece,
    movement,
    effectTriggers,
    canPromote,
    promotionOptions,
    tags,
    tempAssetId,
    blockRules,
    effectRules,
    convertEffectNamesToObjects,
    convertBlockRulesToCaptureBlock,
    convertEffectRulesToEffects,
    onDataChange,
  ]);

  return (
    <div className={className}>
      <NavHeader
        leftButton={
          <Button onClick={onCancel} variant="link">
            Cancel
          </Button>
        }
        rightButton={
          <Button onClick={onSave} variant="link">
            {piece ? 'Save Changes' : 'Create Piece'}
          </Button>
        }
      />

      {/* Title and Images */}
      <div className="flex flex-col items-center justify-center gap-8 pt-16">
        <PieceNameDisplay name={name} onChange={setName} isEditing={true} />
        <PieceImagesDisplay
          pieceTypeId={piece?._id || null}
          tempAssetId={tempAssetId}
          isEditing={true}
          onEditClick={() => setShowAssetDrawer(true)}
          isObjectPiece={isObjectPiece}
          isKing={isKing}
        />
        <PieceTagsDisplay
          tags={tags}
          isEditing={true}
          availableTags={availableTagsFiltered}
          onTagAdd={tag => setTags([...tags, tag])}
          onTagRemove={index => setTags(tags.filter((_, i) => i !== index))}
        />
      </div>

      {/* Settings Section */}
      <PiecePropertySection
        sectionTitle="Settings"
        sectionCheckboxes={[
          <PieceCheckbox
            key="is-king"
            id="is-king"
            checked={isKing}
            label="Is King"
            onChange={setIsKing}
          />,
          <PieceCheckbox
            key="is-object-piece"
            id="is-object-piece"
            checked={isObjectPiece}
            label="Is Object Piece"
            onChange={setIsObjectPiece}
          />,
        ]}
        sectionContent={<div></div>}
      />

      {/* Movement Section - Hidden for object pieces */}
      {!isObjectPiece && (
        <PiecePropertySection
          sectionTitle="Movement"
          sectionCheckboxes={[]}
          sectionContent={
            <PieceMovementDisplay
              movement={movement}
              isEditing={true}
              onMovementChange={setMovement}
            />
          }
        />
      )}

      {/* Effects Section */}
      <PiecePropertySection
        sectionTitle="Effects"
        sectionCheckboxes={[]}
        sectionContent={
          <MultipleEffectsConfigurator
            className="w-full"
            effectRules={effectRules}
            onEffectRulesChange={setEffectRules}
            maxRules={5}
            isKing={isKing}
          />
        }
      />

      {/* Block Rules Section */}
      <PiecePropertySection
        sectionTitle="Block Rules"
        sectionCheckboxes={[]}
        sectionContent={
          <MultipleBlockRulesConfigurator
            className="w-full"
            blockRules={blockRules}
            onBlockRulesChange={setBlockRules}
            maxRules={5}
          />
        }
      />

      {/* Promotion Section - Hidden for kings and object pieces */}
      {!isKing && !isObjectPiece && (
        <PiecePropertySection
          sectionTitle="Promotion"
          sectionCheckboxes={[]}
          sectionContent={
            <div className="space-y-4">
              <PieceSelectorButton
                selectedPieces={promotionOptions}
                onSelectionChange={pieceIds => {
                  setPromotionOptions(pieceIds);
                  // Auto-detect canPromote based on whether any pieces are selected
                  setCanPromote(pieceIds.length > 0);
                }}
                allowMultiple={true}
                placeholder="Select promotion options"
                title="Select Promotion Options"
                description="Choose which pieces this piece can promote to when reaching the opposite side of the board."
                disableBulkSelections={true}
                buttonVariant="outline"
                buttonSize="md"
                className="w-full"
              />
            </div>
          }
        />
      )}

      {/* Drawers */}
      <AssetDrawer
        open={showAssetDrawer}
        onClose={() => setShowAssetDrawer(false)}
        onAssetSelect={async assetId => {
          console.log('Asset selected:', assetId);
          setTempAssetId(assetId);
          setShowAssetDrawer(false);
        }}
        selectedAssetId={piece?.art_asset_id ?? tempAssetId}
      />
    </div>
  );
};

export default PieceBuilder;
