'use client';

import React, { useState } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import PiecesLibraryDrawer from './PiecesLibraryDrawer';
import PieceImage from './PieceImage';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';

interface PieceSelectorButtonProps {
  selectedPieces: Id<'piece_types'>[];
  onSelectionChange: (
    pieceIds: Id<'piece_types'>[],
    selectionType?:
      | 'all'
      | 'all_player_pieces'
      | 'all_object_pieces'
      | 'specific'
  ) => void;
  allowMultiple?: boolean;
  placeholder?: string;
  buttonVariant?: 'default' | 'outline' | 'ghost';
  buttonSize?: 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
  description?: string;
  disabled?: boolean;
  // Given filter (non-overridable by user)
  givenFilter?: {
    kings?: boolean | null; // null = no restriction, true = kings only, false = non-kings only
    objects?: boolean | null; // null = no restriction, true = objects only, false = non-objects only
  };
  disableBulkSelections?: boolean; // If true, only allow specific piece selections
  selectionType?:
    | 'all'
    | 'all_player_pieces'
    | 'all_object_pieces'
    | 'specific'; // Override auto-detection
}

const PieceSelectorButton: React.FC<PieceSelectorButtonProps> = ({
  selectedPieces,
  onSelectionChange,
  allowMultiple = true,
  placeholder = 'Select pieces',
  buttonVariant = 'outline',
  buttonSize = 'md',
  className,
  title = 'Select Pieces',
  description = 'Choose pieces for this configuration',
  disabled = false,
  givenFilter,
  disableBulkSelections = false,
  selectionType,
}) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Get piece data for display
  const pieces = useQuery(api.pieces.list);
  const selectedPiecesData =
    pieces?.filter(piece => selectedPieces.includes(piece._id)) || [];

  const handleOpenDrawer = () => {
    if (disabled) return;
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
  };

  const getSelectionType = (
    pieceIds: Id<'piece_types'>[]
  ): 'all' | 'all_player_pieces' | 'all_object_pieces' | 'specific' => {
    // If override selectionType is provided AND no actual selected pieces, use it
    if (selectionType && pieceIds.length === 0) {
      return selectionType;
    }

    if (!pieces || pieceIds.length === 0) return 'specific';

    // If bulk selections are disabled, always return specific
    if (disableBulkSelections) {
      return 'specific';
    }

    // Apply givenFilter to get the actual available pieces
    let availablePieces = pieces;
    if (givenFilter) {
      availablePieces = pieces.filter(piece => {
        if (givenFilter.kings === true && !piece.is_king) return false;
        if (givenFilter.kings === false && piece.is_king) return false;
        if (givenFilter.objects === true && !piece.is_object_piece)
          return false;
        if (givenFilter.objects === false && piece.is_object_piece)
          return false;
        return true;
      });
    }

    // Check if all available pieces are selected
    if (pieceIds.length === availablePieces.length) {
      return 'all';
    }

    // Check if all player pieces are selected (from available pieces)
    const playerPieces = availablePieces.filter(
      piece => !piece.is_object_piece
    );
    if (
      playerPieces.length > 0 &&
      pieceIds.length === playerPieces.length &&
      pieceIds.every(id => playerPieces.some(piece => piece._id === id))
    ) {
      return 'all_player_pieces';
    }

    // Check if all object pieces are selected (from available pieces)
    const objectPieces = availablePieces.filter(piece => piece.is_object_piece);
    if (
      objectPieces.length > 0 &&
      pieceIds.length === objectPieces.length &&
      pieceIds.every(id => objectPieces.some(piece => piece._id === id))
    ) {
      return 'all_object_pieces';
    }

    return 'specific';
  };

  const handleSelectionChange = (pieceIds: Id<'piece_types'>[]) => {
    const selectionType = getSelectionType(pieceIds);

    if (!allowMultiple && pieceIds.length > 1) {
      // If single selection mode, only keep the last selected piece
      const lastPiece = pieceIds[pieceIds.length - 1];
      if (lastPiece) {
        onSelectionChange([lastPiece], getSelectionType([lastPiece]));
      }
    } else {
      onSelectionChange(pieceIds, selectionType);
    }
  };

  const isSpecialSelection = () => {
    // If we have a selectionType override AND no actual selected pieces, use it to determine special selection
    if (selectionType && selectedPieces.length === 0) {
      return (
        selectionType === 'all' ||
        selectionType === 'all_player_pieces' ||
        selectionType === 'all_object_pieces'
      );
    }

    if (!pieces || selectedPieces.length === 0) return false;

    // If bulk selections are disabled, never show as special
    if (disableBulkSelections) {
      return false;
    }

    // Apply givenFilter to get the actual available pieces
    let availablePieces = pieces;
    if (givenFilter) {
      availablePieces = pieces.filter(piece => {
        if (givenFilter.kings === true && !piece.is_king) return false;
        if (givenFilter.kings === false && piece.is_king) return false;
        if (givenFilter.objects === true && !piece.is_object_piece)
          return false;
        if (givenFilter.objects === false && piece.is_object_piece)
          return false;
        return true;
      });
    }

    // Check if all available pieces are selected
    if (selectedPieces.length === availablePieces.length) {
      return true;
    }

    // Check if all player pieces are selected (from available pieces)
    const playerPieces = availablePieces.filter(
      piece => !piece.is_object_piece
    );
    if (
      playerPieces.length > 0 &&
      selectedPieces.length === playerPieces.length &&
      selectedPieces.every(id => playerPieces.some(piece => piece._id === id))
    ) {
      return true;
    }

    // Check if all object pieces are selected (from available pieces)
    const objectPieces = availablePieces.filter(piece => piece.is_object_piece);
    if (
      objectPieces.length > 0 &&
      selectedPieces.length === objectPieces.length &&
      selectedPieces.every(id => objectPieces.some(piece => piece._id === id))
    ) {
      return true;
    }

    return false;
  };

  const getButtonText = () => {
    // If we have a selectionType override AND no actual selected pieces, use it to determine the display text
    if (selectionType && selectedPieces.length === 0) {
      switch (selectionType) {
        case 'all':
          return 'All pieces';
        case 'all_player_pieces':
          return 'All player pieces';
        case 'all_object_pieces':
          return 'All object pieces';
        case 'specific':
        default:
          break;
      }
    }

    if (selectedPieces.length === 0) {
      return placeholder;
    }

    if (selectedPieces.length === 1) {
      const piece = selectedPiecesData[0];
      return piece?.name || 'Selected piece';
    }

    // Use the improved detection logic
    const detectedSelectionType = getSelectionType(selectedPieces);

    switch (detectedSelectionType) {
      case 'all':
        return 'All pieces';
      case 'all_player_pieces':
        return 'All player pieces';
      case 'all_object_pieces':
        return 'All object pieces';
      case 'specific':
      default:
        return `${selectedPieces.length} pieces selected`;
    }
  };

  const getButtonSizeClasses = () => {
    switch (buttonSize) {
      case 'sm':
        return 'h-8 px-3 text-sm';
      case 'lg':
        return 'h-12 px-6 text-lg';
      default:
        return 'h-10 px-4 text-base';
    }
  };

  const getButtonStyleClasses = () => {
    return 'bg-paper-grey border-transparent text-stone-950 rounded-full text-center';
  };

  return (
    <>
      <Button
        onClick={disabled ? undefined : handleOpenDrawer}
        variant={buttonVariant}
        disabled={disabled}
        className={cn(
          'flex min-w-0 items-center gap-2',
          getButtonSizeClasses(),
          getButtonStyleClasses(),
          disabled && '!opacity-100',
          className
        )}
      >
        {/* Display selected pieces */}
        {selectedPieces.length > 0 && !isSpecialSelection() && (
          <div className="flex items-center gap-1">
            {selectedPiecesData.slice(0, 3).map(piece => (
              <div key={piece._id} className="flex-shrink-0">
                <div className="h-6 w-6">
                  <PieceImage
                    pieceTypeId={piece._id}
                    color="white"
                    className="h-full w-full"
                  />
                </div>
              </div>
            ))}
            {selectedPieces.length > 3 && (
              <span className="text-xs text-gray-500">
                +{selectedPieces.length - 3}
              </span>
            )}
          </div>
        )}

        {/* Button text */}
        <span className="truncate">{getButtonText()}</span>

        {/* Dropdown arrow */}
        {!disabled && (
          <svg
            className="h-4 w-4 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        )}
      </Button>

      {/* Pieces Library Drawer */}
      <PiecesLibraryDrawer
        isOpen={isDrawerOpen && !disabled}
        onClose={handleCloseDrawer}
        selectedPieces={selectedPieces}
        onSelectionChange={handleSelectionChange}
        title={title}
        description={description}
        givenFilter={givenFilter}
        disableBulkSelections={disableBulkSelections}
        selectionType={selectionType}
      />
    </>
  );
};

export default PieceSelectorButton;
