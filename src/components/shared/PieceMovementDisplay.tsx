'use client';

import React from 'react';
import MovementPattern from '../MovementPattern';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';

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

interface PieceMovementDisplayProps {
  movement: PieceMovement;
  isEditing?: boolean;
  onMovementChange?: (movement: PieceMovement) => void;
  className?: string;
}

const PieceMovementDisplay: React.FC<PieceMovementDisplayProps> = ({
  movement,
  isEditing = false,
  onMovementChange,
  className = ""
}) => {
  const handleBaseMovementChange = (data: MovementPattern) => {
    if (!isEditing || !onMovementChange) return;
    
    onMovementChange({
      ...movement,
      baseMovement: data,
    });
  };

  const handleFirstMovementToggle = (checked: boolean) => {
    if (!isEditing || !onMovementChange) return;

    onMovementChange({
      ...movement,
      specialFirstMovement: checked
        ? {
            pattern: Array(5)
              .fill(null)
              .map(() => Array(5).fill(0)),
            infiniteRays: Array(8).fill(false),
            canJump: false,
          }
        : undefined,
    });
  };

  const handleFirstMovementChange = (data: MovementPattern) => {
    if (!isEditing || !onMovementChange) return;

    onMovementChange({
      ...movement,
      specialFirstMovement: data,
    });
  };

  const handleCaptureMovementToggle = (checked: boolean) => {
    if (!isEditing || !onMovementChange) return;

    onMovementChange({
      ...movement,
      specialCaptureMovement: checked
        ? {
            pattern: Array(5)
              .fill(null)
              .map(() => Array(5).fill(0)),
            infiniteRays: Array(8).fill(false),
            canJump: false,
          }
        : undefined,
    });
  };

  const handleCaptureMovementChange = (data: MovementPattern) => {
    if (!isEditing || !onMovementChange) return;

    onMovementChange({
      ...movement,
      specialCaptureMovement: data,
    });
  };

  return (
    <div className={`grid grid-cols-3 gap-6 ${className}`}>
      {/* Normal Movement - Always visible */}
      <div>
        <MovementPattern
          data={movement.baseMovement}
          onChange={isEditing ? handleBaseMovementChange : () => {}}
          title="Normal Movement"
          disabled={!isEditing}
        />
      </div>

      {/* First Move - Always visible, conditionally enabled */}
      <div
        className={
          !movement.specialFirstMovement
            ? 'opacity-50'
            : ''
        }
      >
        {isEditing && (
          <div className="flex items-center justify-center gap-2 mb-2">
            <Checkbox
              checked={!!movement.specialFirstMovement}
              onCheckedChange={checked => handleFirstMovementToggle(checked === true)}
            />
            <Label className="text-sm font-medium text-gray-700">
              Special First Movement
            </Label>
          </div>
        )}
        <MovementPattern
          data={
            movement.specialFirstMovement || {
              pattern: Array(5)
                .fill(null)
                .map(() => Array(5).fill(0)),
              infiniteRays: Array(8).fill(false),
              canJump: false,
            }
          }
          onChange={isEditing ? handleFirstMovementChange : () => {}}
          title={isEditing ? '' : 'Special First Movement'}
          disabled={!isEditing || !movement.specialFirstMovement}
        />
      </div>

      {/* Capture Move - Always visible, conditionally enabled */}
      <div
        className={
          !movement.specialCaptureMovement
            ? 'opacity-50'
            : ''
        }
      >
        {isEditing && (
          <div className="flex items-center justify-center gap-2 mb-2">
            <Checkbox
              checked={!!movement.specialCaptureMovement}
              onCheckedChange={checked => handleCaptureMovementToggle(checked === true)}
            />
            <Label className="text-sm font-medium text-gray-700">
              Special Capture Movement
            </Label>
          </div>
        )}
        <MovementPattern
          data={
            movement.specialCaptureMovement || {
              pattern: Array(5)
                .fill(null)
                .map(() => Array(5).fill(0)),
              infiniteRays: Array(8).fill(false),
              canJump: false,
            }
          }
          onChange={isEditing ? handleCaptureMovementChange : () => {}}
          title={isEditing ? '' : 'Special Capture Movement'}
          disabled={!isEditing || !movement.specialCaptureMovement}
        />
      </div>
    </div>
  );
};

export default PieceMovementDisplay;
