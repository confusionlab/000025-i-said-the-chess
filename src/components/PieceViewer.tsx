'use client';

import React, { useMemo } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import PiecePropertySection from './PiecePropertySection';
import PieceNameDisplay from './shared/PieceNameDisplay';
import PieceImagesDisplay from './shared/PieceImagesDisplay';
import PieceCheckbox from './shared/PieceCheckbox';
import PieceTagsDisplay from './shared/PieceTagsDisplay';
import PieceMovementDisplay from './shared/PieceMovementDisplay';
import PiecePromotionDisplay from './shared/PiecePromotionDisplay';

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
  className = ""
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
      {/* Title and Images */}
      <div className="flex flex-col items-center justify-center gap-8 pt-16">
        <PieceNameDisplay name={piece.name} />
        <PieceImagesDisplay pieceTypeId={piece._id} />
      </div>

      {/* Settings Section */}
      <PiecePropertySection
        sectionTitle="Settings"
        sectionCheckboxes={[
          <PieceCheckbox
            key="is-king"
            id="is-king"
            checked={piece.is_king}
            label="Is King"
            disabled={true}
          />,
          <PieceCheckbox
            key="is-object-piece"
            id="is-object-piece"
            checked={piece.is_object_piece}
            label="Is Object Piece"
            disabled={true}
          />,
        ]}
        sectionContent={
          <PieceTagsDisplay tags={piece.tags || []} />
        }
      />

      {/* Movement Section */}
      <PiecePropertySection
        sectionTitle="Movement"
        sectionCheckboxes={[]}
        sectionContent={
          <PieceMovementDisplay movement={normalizedMovement} />
        }
      />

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

      {/* Capture Restrictions Section */}
      <PiecePropertySection
        sectionTitle="Capture Restrictions"
        sectionCheckboxes={[]}
        sectionContent={
          <div className="text-sm text-gray-600">
            {piece.metadata?.captureBlock?.blockRules &&
            piece.metadata.captureBlock.blockRules.length > 0
              ? `${piece.metadata.captureBlock.blockRules.length} restriction(s) configured`
              : 'No capture restrictions configured'}
          </div>
        }
      />

      {/* Promotion Section */}
      <PiecePropertySection
        sectionTitle="Promotion"
        sectionCheckboxes={[
          <PieceCheckbox
            key="can-promote"
            id="can-promote"
            checked={piece.can_promote ?? false}
            label="Can Promote"
            disabled={true}
          />,
        ]}
        sectionContent={
          <PiecePromotionDisplay
            canPromote={piece.can_promote ?? false}
            promotionOptions={piece.promotion_options || []}
          />
        }
      />
    </div>
  );
};

export default PieceViewer;
