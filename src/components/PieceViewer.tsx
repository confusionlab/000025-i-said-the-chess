'use client';

import React, { useMemo } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { NavHeader } from './NavHeader';
import { Button } from './ui/button';
import PiecePropertySection from './PiecePropertySection';
import PieceNameDisplay from './shared/PieceNameDisplay';
import PieceImagesDisplay from './shared/PieceImagesDisplay';
import PieceCheckbox from './shared/PieceCheckbox';
import PieceTagsDisplay from './shared/PieceTagsDisplay';
import PieceMovementDisplay from './shared/PieceMovementDisplay';
import PieceSelectorButton from './PieceSelectorButton';
import PieceImage from './PieceImage';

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
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
        }
        rightButton={
          <div className="flex items-center gap-3">
            <Button
              onClick={onDuplicate}
              variant="link"
              className="text-blue-600 hover:text-blue-700"
              title="Duplicate piece"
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
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </Button>
            <Button
              onClick={onDelete}
              variant="link"
              className="text-red-600 hover:text-red-700"
              title="Delete piece"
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
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </Button>
            <Button onClick={onEdit} variant="link">
              Edit Piece
            </Button>
          </div>
        }
      />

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
        sectionContent={<PieceTagsDisplay tags={piece.tags || []} />}
      />

      {/* Movement Section */}
      <PiecePropertySection
        sectionTitle="Movement"
        sectionCheckboxes={[]}
        sectionContent={<PieceMovementDisplay movement={normalizedMovement} />}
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
            {(piece.metadata as any)?.['captureBlock']?.['blockRules'] &&
            (piece.metadata as any)['captureBlock']['blockRules'].length > 0
              ? `${(piece.metadata as any)['captureBlock']['blockRules'].length} restriction(s) configured`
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
            checked={(piece.promotion_options?.length ?? 0) > 0}
            label="Can Promote"
            disabled={true}
          />,
        ]}
        sectionContent={
          <div className="space-y-2">
            {piece.promotion_options && piece.promotion_options.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-700">
                    Can promote to:
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {piece.promotion_options.map(pieceId => (
                    <div
                      key={pieceId}
                      className="flex items-center gap-2 rounded-lg bg-blue-100 px-3 py-2 text-sm text-blue-800"
                    >
                      <PieceImage pieceTypeId={pieceId} color="white" />
                      <span>{pieceId}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Cannot promote</p>
            )}
          </div>
        }
      />
    </div>
  );
};

export default PieceViewer;
