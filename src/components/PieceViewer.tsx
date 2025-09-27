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
  effects?: Array<{ name: string }>;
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
}

const PieceViewer: React.FC<PieceViewerProps> = ({
  piece,
  onEdit,
  onDuplicate,
  onDelete,
  onClose,
  className = '',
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

  return (
    <div className={className}>
      <NavHeader
        leftButton={
          <button
            onClick={onClose}
            className="rounded-lg p-2 transition-colors"
            title="Back to pieces library"
          >
            <Icon name="back" alt="Back" />
          </button>
        }
        rightButton={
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

      {/* Effects Section */}
      <PiecePropertySection
        sectionTitle="Effects"
        sectionCheckboxes={[]}
        sectionContent={
          <div className="text-sm text-gray-600">
            {piece.effects && piece.effects.length > 0
              ? `Active effects: ${piece.effects.map(e => e.name).join(', ')}`
              : 'No effects configured'}
          </div>
        }
      />

      {/* Block Rules Section */}
      <PiecePropertySection
        sectionTitle="Block Rules"
        sectionCheckboxes={[]}
        sectionContent={
          <div className="space-y-4">
            {(() => {
              const captureBlock = piece.metadata?.['captureBlock'] as any;
              if (!captureBlock?.blockRules?.[0]) {
                return (
                  <div className="text-sm text-gray-500">
                    No capture restrictions configured
                  </div>
                );
              }

              const rule = captureBlock.blockRules[0];
              const condition = rule.condition as any;
              const conditionType = Object.keys(condition)[0];

              return (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">
                        Condition:
                      </span>
                      <div className="mt-1 text-gray-600">
                        {conditionType === 'always'
                          ? 'Always'
                          : conditionType === 'hasCarriedObject'
                            ? 'Has Carried Object'
                            : conditionType === 'lacksCarriedObject'
                              ? 'Lacks Carried Object'
                              : conditionType ===
                                  'hasMoreThanNumberOfCarriedObjects'
                                ? 'Has More Than N Carried Objects'
                                : conditionType ===
                                    'doesntHaveMoreThanNumberOfObjects'
                                  ? "Doesn't Have More Than N Objects"
                                  : conditionType}
                      </div>
                    </div>

                    <div>
                      <span className="font-medium text-gray-700">
                        Subject:
                      </span>
                      <div className="mt-1 text-gray-600">
                        {rule.subject === 'attacker'
                          ? 'Attacker'
                          : rule.subject === 'defender'
                            ? 'Defender'
                            : rule.subject}
                      </div>
                    </div>
                  </div>

                  {conditionType &&
                    conditionType !== 'always' &&
                    condition[conditionType]?.pieceTypeId && (
                      <div>
                        <span className="font-medium text-gray-700">
                          Condition Piece:
                        </span>
                        <div className="mt-1 text-gray-600">
                          {condition[conditionType].pieceTypeId}
                        </div>
                      </div>
                    )}

                  {conditionType &&
                    conditionType.includes('MoreThan') &&
                    condition[conditionType]?.number && (
                      <div>
                        <span className="font-medium text-gray-700">
                          Number:
                        </span>
                        <div className="mt-1 text-gray-600">
                          {condition[conditionType].number}
                        </div>
                      </div>
                    )}

                  {rule.opponentPieceType && (
                    <div>
                      <span className="font-medium text-gray-700">
                        Opponent Piece Type:
                      </span>
                      <div className="mt-1 text-gray-600">
                        {JSON.stringify(rule.opponentPieceType, null, 2)}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        }
      />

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
                filterByKings={false}
                disableBulkSelections={true}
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
