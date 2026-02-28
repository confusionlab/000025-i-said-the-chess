'use client';

import React, { useMemo } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { NavHeader } from './NavHeader';
import { Button } from './ui/button';
import PiecePropertySection from './PiecePropertySection';
import PieceNameDisplay from './shared/PieceNameDisplay';
import PieceImagesDisplay from './shared/PieceImagesDisplay';
import PieceTagsDisplay from './shared/PieceTagsDisplay';
import PieceMovementDisplay from './shared/PieceMovementDisplay';
import PieceSelectorButton from './PieceSelectorButton';
import Icon from './Icon';
import {
  MultipleEffectsConfigurator,
  EffectRule,
} from './MultipleEffectsConfigurator';
import {
  MultipleBlockRulesConfigurator,
  BlockRule,
} from './MultipleBlockRulesConfigurator';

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
  is_king: boolean;
  is_object_piece: boolean;
  movement: any; // The raw movement data from the database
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
  can_promote?: boolean;
  promotion_options?: Id<'piece_types'>[];
  tags?: string[];
  metadata?: Record<string, unknown>;
  art_asset_id?: Id<'assets'>;
}

interface PieceViewerProps {
  piece: PieceType;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onClose?: () => void;
  className?: string;
  variant?: 'default' | 'mini';
}

const PieceViewer: React.FC<PieceViewerProps> = ({
  piece,
  onEdit,
  onDuplicate,
  onDelete,
  onClose,
  className = '',
  variant = 'default',
}) => {
  // Normalize movement data for display
  const normalizedMovement = useMemo<PieceMovement>(() => {
    const defaultPattern = Array(5)
      .fill(null)
      .map(() => Array(5).fill(0));
    const toEightBools = (value: boolean | boolean[] | undefined): boolean[] =>
      Array.isArray(value) ? value : Array(8).fill(!!value);

    if (!piece.movement) {
      return {
        baseMovement: {
          pattern: defaultPattern,
          infiniteRays: Array(8).fill(false),
          canJump: false,
        },
      };
    }

    const m: any = piece.movement;
    const baseSrc: any = m.baseMovement
      ? m.baseMovement
      : m.pattern
        ? {
            pattern: m.pattern,
            infiniteRays: m.infiniteRays,
            canJump: m.canJump,
          }
        : undefined;
    const firstSrc: any = m.specialFirstMovement
      ? m.specialFirstMovement
      : m.firstMove
        ? { pattern: m.firstMove, infiniteRays: false, canJump: false }
        : undefined;
    const captureSrc: any = m.specialCaptureMovement
      ? m.specialCaptureMovement
      : m.captureMove
        ? { pattern: m.captureMove, infiniteRays: false, canJump: false }
        : undefined;

    const movementNormalized: PieceMovement = {
      baseMovement: baseSrc?.pattern
        ? {
            pattern: baseSrc.pattern,
            infiniteRays: toEightBools(baseSrc.infiniteRays),
            canJump: !!baseSrc.canJump,
          }
        : {
            pattern: defaultPattern,
            infiniteRays: Array(8).fill(false),
            canJump: false,
          },
      specialFirstMovement: firstSrc?.pattern
        ? {
            pattern: firstSrc.pattern,
            infiniteRays: toEightBools(firstSrc.infiniteRays),
            canJump: !!firstSrc.canJump,
          }
        : undefined,
      specialCaptureMovement: captureSrc?.pattern
        ? {
            pattern: captureSrc.pattern,
            infiniteRays: toEightBools(captureSrc.infiniteRays),
            canJump: !!captureSrc.canJump,
          }
        : undefined,
    };

    return movementNormalized;
  }, [piece.movement]);

  // Convert effects to EffectRule format for display
  const effectRules = useMemo<EffectRule[]>(() => {
    if (!piece.effects || piece.effects.length === 0) return [];

    return piece.effects.map((effect, index) => {
      const trigger = effect.trigger || {};
      const commands = effect.commands || [];

      // Extract when value
      let whenValue = trigger.event || 'OnCaptured';
      let selectedWhenPieces: Id<'piece_types'>[] = [];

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
          delete condition.targetPieceType;
        }

        // Extract from custom wrapper if present
        if (condition.custom && condition.custom.type === 'targetPieceIn') {
          selectedWhenPieces = condition.custom.pieceTypeIds || [];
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
        if (command) {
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
      }

      return {
        id: `effect-${index + 1}`,
        whenValue,
        selectedWhenPieces,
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
  }, [piece.effects]);

  // Convert block rules to BlockRule format for display
  const blockRules = useMemo<BlockRule[]>(() => {
    const captureBlock = piece.metadata?.['captureBlock'] as any;
    if (!captureBlock?.blockRules || captureBlock.blockRules.length === 0)
      return [];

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
  }, [piece.metadata]);

  return (
    <div className={className}>
      <NavHeader
        leftButton={
          <button
            onClick={onClose}
            className="rounded-lg p-2 transition-colors"
            title={variant === 'mini' ? 'Close' : 'Back to pieces library'}
          >
            <Icon name="back" alt="Back" />
          </button>
        }
        rightButton={
          variant === 'default' ? (
            <div className="flex items-center">
              <Button
                onClick={onDuplicate}
                variant="link"
                title="Duplicate piece"
              >
                <Icon name="duplicate" alt="Duplicate" />
              </Button>
              <Button onClick={onDelete} variant="link" title="Delete piece">
                <Icon name="trash" alt="Delete" />
              </Button>
              <Button
                onClick={onEdit}
                variant="link"
                className="text-gray-600 hover:text-gray-700"
                title="Edit piece"
              >
                <Icon name="edit" alt="Edit" />
              </Button>
            </div>
          ) : null
        }
      />

      {/* Title and Images */}
      <div className="flex flex-col items-center justify-center gap-8 pt-16">
        <PieceNameDisplay name={piece.name} />
        <PieceImagesDisplay
          pieceTypeId={piece._id}
          isObjectPiece={piece.is_object_piece}
        />
        <PieceTagsDisplay tags={piece.tags || []} />
      </div>

      {/* Movement Section - Hidden for object pieces */}
      {!piece.is_object_piece && (
        <PiecePropertySection
          sectionTitle="Movement"
          sectionCheckboxes={[]}
          sectionContent={
            <PieceMovementDisplay movement={normalizedMovement} />
          }
        />
      )}

      {/* Effects Section - Only show if there are effects */}
      {effectRules.length > 0 && (
        <PiecePropertySection
          sectionTitle="Effects"
          sectionCheckboxes={[]}
          sectionContent={
            <MultipleEffectsConfigurator
              className="w-full"
              effectRules={effectRules}
              onEffectRulesChange={() => {}} // No-op for read-only mode
              maxRules={5}
              isKing={piece.is_king}
              disabled={true}
            />
          }
        />
      )}

      {/* Block Rules Section - Only show if there are block rules */}
      {blockRules.length > 0 && (
        <PiecePropertySection
          sectionTitle="Block Rules"
          sectionCheckboxes={[]}
          sectionContent={
            <MultipleBlockRulesConfigurator
              className="w-full"
              blockRules={blockRules}
              onBlockRulesChange={() => {}} // No-op for read-only mode
              maxRules={5}
              disabled={true}
            />
          }
        />
      )}

      {/* Promotion Section - Hidden for kings and object pieces */}
      {!piece.is_king && !piece.is_object_piece && (
        <PiecePropertySection
          sectionTitle="Promotion"
          sectionCheckboxes={[]}
          sectionContent={
            <div className="space-y-4">
              <PieceSelectorButton
                selectedPieces={piece.promotion_options || []}
                onSelectionChange={() => {}} // No-op for read-only mode
                allowMultiple={true}
                placeholder="No promotion options"
                title="Promotion Options"
                description="Pieces this piece can promote to"
                givenFilter={{ kings: false }} // Don't allow kings as promotion options
                disableBulkSelections={false} // Enable bulk selections for display
                buttonVariant="outline"
                buttonSize="md"
                className="w-full"
                disabled={true} // Make it read-only
              />
            </div>
          }
        />
      )}
    </div>
  );
};

export default PieceViewer;
