'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { NavHeader } from './NavHeader';
import PiecePropertySection from './PiecePropertySection';
import PieceNameDisplay from './shared/PieceNameDisplay';
import PieceImagesDisplay from './shared/PieceImagesDisplay';
import PieceCheckbox from './shared/PieceCheckbox';
import PieceTagsDisplay from './shared/PieceTagsDisplay';
import PieceMovementDisplay from './shared/PieceMovementDisplay';
import PieceSelectorButton from './PieceSelectorButton';
import EffectsSection from './EffectsSection';
import { BlockRuleConfigurator } from './BlockRuleConfigurator';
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
  const [newTag, setNewTag] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [tempAssetId, setTempAssetId] = useState<Id<'assets'> | null>(null);
  const [captureBlock, setCaptureBlock] = useState<any>(undefined);
  const [blockRuleConfig, setBlockRuleConfig] = useState<{
    condition: string;
    conditionPieces: Id<'piece_types'>[];
    conditionNumber: number;
    blockType: string;
    blockPieces: Id<'piece_types'>[];
    exceptPieces: Id<'piece_types'>[];
    blockSelectionType:
      | 'all'
      | 'all_player_pieces'
      | 'all_object_pieces'
      | 'specific';
  }>({
    condition: 'always',
    conditionPieces: [],
    conditionNumber: 1,
    blockType: 'attacker',
    blockPieces: [],
    exceptPieces: [],
    blockSelectionType: 'specific',
  });
  const [showAssetDrawer, setShowAssetDrawer] = useState(false);
  const [hasLoadedInitialData, setHasLoadedInitialData] = useState(false);

  // Get pieces data for conversion logic
  const pieces = useQuery(api.pieces.list);

  // Helper function to convert captureBlock back to blockRuleConfig
  const convertCaptureBlockToBlockRuleConfig = useCallback(
    (captureBlock: any) => {
      if (!captureBlock?.blockRules?.[0]) {
        return {
          condition: 'always',
          conditionPieces: [] as Id<'piece_types'>[],
          conditionNumber: 1,
          blockType: 'attacker',
          blockPieces: [] as Id<'piece_types'>[],
          exceptPieces: [] as Id<'piece_types'>[],
          blockSelectionType: 'specific' as const,
        };
      }

      const rule = captureBlock.blockRules[0];
      const condition = rule.condition as any;
      const conditionType = Object.keys(condition)[0];

      let convertedCondition = 'always';
      let conditionPieces: Id<'piece_types'>[] = [];
      let conditionNumber = 1;

      switch (conditionType) {
        case 'hasCarriedObject':
          convertedCondition = 'hasCarriedObject';
          conditionPieces = condition.hasCarriedObject.pieceTypeId
            ? [condition.hasCarriedObject.pieceTypeId]
            : [];
          break;
        case 'lacksCarriedObject':
          convertedCondition = 'lacksCarriedObject';
          conditionPieces = condition.lacksCarriedObject.pieceTypeId
            ? [condition.lacksCarriedObject.pieceTypeId]
            : [];
          break;
        case 'hasMoreThanNumberOfCarriedObjects':
          convertedCondition = 'hasMoreThanNumberOfCarriedObjects';
          conditionPieces = condition.hasMoreThanNumberOfCarriedObjects
            .pieceTypeId
            ? [condition.hasMoreThanNumberOfCarriedObjects.pieceTypeId]
            : [];
          conditionNumber =
            condition.hasMoreThanNumberOfCarriedObjects.number || 1;
          break;
        case 'doesntHaveMoreThanNumberOfObjects':
          convertedCondition = 'doesntHaveMoreThanNumberOfObjects';
          conditionPieces = condition.doesntHaveMoreThanNumberOfObjects
            .pieceTypeId
            ? [condition.doesntHaveMoreThanNumberOfObjects.pieceTypeId]
            : [];
          conditionNumber =
            condition.doesntHaveMoreThanNumberOfObjects.number || 1;
          break;
        case 'hasAnyOfObjects':
          convertedCondition = 'hasAnyOfObjects';
          conditionPieces = condition.hasAnyOfObjects.pieceTypeIds || [];
          break;
        case 'doesntHaveAnyOfObjects':
          convertedCondition = 'doesntHaveAnyOfObjects';
          conditionPieces = condition.doesntHaveAnyOfObjects.pieceTypeIds || [];
          break;
      }

      // Extract blockPieces and selection type from opponentPieceType
      let blockPieces: Id<'piece_types'>[] = [];
      let exceptPieces: Id<'piece_types'>[] = [];
      let blockSelectionType:
        | 'all'
        | 'all_player_pieces'
        | 'all_object_pieces'
        | 'specific' = 'specific';

      if (rule.opponentPieceType) {
        const opponentType = rule.opponentPieceType;
        console.log('Found opponentPieceType:', opponentType);
        blockSelectionType = opponentType.type;
        console.log('Set blockSelectionType to:', blockSelectionType);

        if (
          opponentType.type === 'specific' &&
          (opponentType.specificPieceTypeId ||
            opponentType.specificPieceTypeIds)
        ) {
          if (
            opponentType.specificPieceTypeIds &&
            opponentType.specificPieceTypeIds.length > 0
          ) {
            blockPieces = opponentType.specificPieceTypeIds;
            console.log('Multiple specific pieces selected:', blockPieces);
          } else if (opponentType.specificPieceTypeId) {
            blockPieces = [opponentType.specificPieceTypeId];
            console.log('Single specific piece selected:', blockPieces);
          }
        } else if (
          opponentType.type === 'all' ||
          opponentType.type === 'all_player_pieces' ||
          opponentType.type === 'all_object_pieces'
        ) {
          // For bulk selections, we need to get all pieces and filter them
          // This will be handled by the PieceSelectorButton component when it detects the selectionType
          blockPieces = []; // Empty array, the component will handle the bulk selection display
          console.log(
            'Bulk selection detected, blockPieces set to empty array'
          );
        }
        exceptPieces = (opponentType.except || []) as Id<'piece_types'>[];
        console.log('Except pieces:', exceptPieces);
      } else {
        console.log('No opponentPieceType found in rule');
      }

      return {
        condition: convertedCondition,
        conditionPieces,
        conditionNumber,
        blockType: (rule.subject || 'attacker') as string,
        blockPieces,
        exceptPieces,
        blockSelectionType: (blockSelectionType || 'specific') as
          | 'all'
          | 'all_player_pieces'
          | 'all_object_pieces'
          | 'specific',
      };
    },
    []
  );

  // Update blockRuleConfig when piece data changes (only once per piece)
  useEffect(() => {
    if (piece && piece.metadata?.['captureBlock'] && !hasLoadedInitialData) {
      const convertedConfig = convertCaptureBlockToBlockRuleConfig(
        piece.metadata['captureBlock']
      );
      setBlockRuleConfig(convertedConfig);
      setHasLoadedInitialData(true);
    } else if (!piece) {
      // Reset when no piece is selected
      setHasLoadedInitialData(false);
    }
  }, [piece, convertCaptureBlockToBlockRuleConfig, hasLoadedInitialData]);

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
        captureBlock: piece.metadata?.['captureBlock'] || undefined,
        blockRuleConfig: convertCaptureBlockToBlockRuleConfig(
          piece.metadata?.['captureBlock']
        ),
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
        captureBlock: undefined,
        blockRuleConfig: {
          condition: 'always',
          conditionPieces: [] as Id<'piece_types'>[],
          conditionNumber: 1,
          blockType: 'attacker',
          blockPieces: [] as Id<'piece_types'>[],
          exceptPieces: [] as Id<'piece_types'>[],
          blockSelectionType: 'specific',
          exceptSelectionType: 'specific' as const,
        },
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
    setCaptureBlock(formState.captureBlock);
    setBlockRuleConfig(
      formState.blockRuleConfig as {
        condition: string;
        conditionPieces: Id<'piece_types'>[];
        conditionNumber: number;
        blockType: string;
        blockPieces: Id<'piece_types'>[];
        exceptPieces: Id<'piece_types'>[];
        blockSelectionType:
          | 'all'
          | 'all_player_pieces'
          | 'all_object_pieces'
          | 'specific';
      }
    );
  }, [formState]);

  // Filter available tags based on current input and existing tags
  const availableTagsFiltered =
    availableTags?.filter(tag => {
      const matchesInput =
        newTag.length === 0 || tag.toLowerCase().includes(newTag.toLowerCase());
      const notAlreadyAdded = !tags.includes(tag);
      return matchesInput && notAlreadyAdded;
    }) || [];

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

  // Helper function to convert blockRuleConfig condition to captureBlock format
  const convertConditionToCaptureRestriction = useCallback(
    (
      condition: string,
      conditionPieces: Id<'piece_types'>[],
      conditionNumber: number
    ) => {
      switch (condition) {
        case 'always':
          return { hasCarriedObject: { pieceTypeId: '' } }; // Default condition
        case 'hasCarriedObject':
          return {
            hasCarriedObject: { pieceTypeId: conditionPieces[0] || '' },
          };
        case 'lacksCarriedObject':
          return {
            lacksCarriedObject: { pieceTypeId: conditionPieces[0] || '' },
          };
        case 'hasMoreThanNumberOfCarriedObjects':
          return {
            hasMoreThanNumberOfCarriedObjects: {
              pieceTypeId: conditionPieces[0] || '',
              number: conditionNumber,
            },
          };
        case 'doesntHaveMoreThanNumberOfObjects':
          return {
            doesntHaveMoreThanNumberOfObjects: {
              pieceTypeId: conditionPieces[0] || '',
              number: conditionNumber,
            },
          };
        case 'hasAnyOfObjects':
          return { hasAnyOfObjects: { pieceTypeIds: conditionPieces } };
        case 'doesntHaveAnyOfObjects':
          return { doesntHaveAnyOfObjects: { pieceTypeIds: conditionPieces } };
        default:
          return { hasCarriedObject: { pieceTypeId: '' } };
      }
    },
    []
  );

  // Notify parent of data changes
  useEffect(() => {
    if (onDataChange) {
      console.log('Saving blockRuleConfig state:', blockRuleConfig);

      // Convert blockRuleConfig to captureBlock format
      const convertedCaptureBlock = blockRuleConfig
        ? {
            blockRules: [
              {
                condition: convertConditionToCaptureRestriction(
                  blockRuleConfig.condition,
                  blockRuleConfig.conditionPieces,
                  blockRuleConfig.conditionNumber
                ),
                subject: blockRuleConfig.blockType as 'attacker' | 'defender',
                opponentPieceType: convertBlockPiecesToOpponentType(
                  blockRuleConfig.blockPieces,
                  blockRuleConfig.exceptPieces,
                  blockRuleConfig.blockSelectionType
                ),
              },
            ],
          }
        : undefined;

      const metadataToSave = {
        ...(captureBlock && { captureBlock }),
        ...(convertedCaptureBlock && { captureBlock: convertedCaptureBlock }),
      };

      const pieceData = {
        name,
        is_king: isKing,
        is_object_piece: isObjectPiece,
        movement,
        effects: convertEffectNamesToObjects(effectTriggers),
        can_promote: canPromote,
        promotion_options: promotionOptions,
        ...(tags.length > 0 && { tags: tags }),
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
    captureBlock,
    blockRuleConfig,
    convertEffectNamesToObjects,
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
        sectionContent={
          <PieceTagsDisplay
            tags={tags}
            isEditing={true}
            newTag={newTag}
            availableTags={availableTagsFiltered}
            showSuggestions={showTagSuggestions}
            onTagAdd={tag => setTags([...tags, tag])}
            onTagRemove={index => setTags(tags.filter((_, i) => i !== index))}
            onNewTagChange={setNewTag}
            onShowSuggestionsChange={setShowTagSuggestions}
          />
        }
      />

      {/* Movement Section */}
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

      {/* Effects Section */}
      <PiecePropertySection
        sectionTitle="Effects"
        sectionCheckboxes={[]}
        sectionContent={
          <EffectsSection
            selectedEffects={effectTriggers}
            onEffectsChange={setEffectTriggers}
          />
        }
      />

      {/* Block Rules Section */}
      <PiecePropertySection
        sectionTitle="Block Rules"
        sectionCheckboxes={[]}
        sectionContent={
          <BlockRuleConfigurator
            className="w-full"
            conditionValue={blockRuleConfig.condition}
            onConditionChange={value =>
              setBlockRuleConfig(prev => ({ ...prev, condition: value }))
            }
            selectedPiece={blockRuleConfig.conditionPieces}
            onSelectedPieceChange={pieces =>
              setBlockRuleConfig(prev => ({ ...prev, conditionPieces: pieces }))
            }
            selectedPiecesMultiple={blockRuleConfig.conditionPieces}
            onSelectedPiecesMultipleChange={pieces =>
              setBlockRuleConfig(prev => ({ ...prev, conditionPieces: pieces }))
            }
            numberValue={blockRuleConfig.conditionNumber.toString()}
            onNumberValueChange={value =>
              setBlockRuleConfig(prev => ({
                ...prev,
                conditionNumber: parseInt(value) || 1,
              }))
            }
            blockValue={blockRuleConfig.blockType}
            onBlockValueChange={value =>
              setBlockRuleConfig(prev => ({ ...prev, blockType: value }))
            }
            selectedBlockPieces={blockRuleConfig.blockPieces}
            blockSelectionType={blockRuleConfig.blockSelectionType}
            onSelectedBlockPiecesChange={(pieces, selectionType) => {
              console.log('User changed block pieces:', {
                pieces,
                selectionType,
              });
              setBlockRuleConfig(prev => ({
                ...prev,
                blockPieces: pieces,
                blockSelectionType: selectionType || 'specific',
              }));
            }}
            selectedExceptPieces={blockRuleConfig.exceptPieces}
            onSelectedExceptPiecesChange={pieces =>
              setBlockRuleConfig(prev => ({
                ...prev,
                exceptPieces: pieces,
              }))
            }
          />
        }
      />

      {/* Promotion Section */}
      <PiecePropertySection
        sectionTitle="Promotion"
        sectionCheckboxes={[]}
        sectionContent={
          <div className="space-y-4">
            <div>
              <h4 className="mb-2 text-lg font-medium text-gray-900">
                Promotion Options
              </h4>
              <p className="mb-4 text-sm text-gray-600">
                Select which pieces this piece can promote to when reaching the
                opposite side of the board.
              </p>
            </div>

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
              filterByKings={false} // Don't allow promoting to kings
              disableBulkSelections={true}
              buttonVariant="outline"
              buttonSize="md"
              className="w-full"
            />

            {!canPromote && (
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-center text-sm text-gray-500">
                  No promotion options selected. This piece will not be able to
                  promote.
                </p>
              </div>
            )}
          </div>
        }
      />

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
