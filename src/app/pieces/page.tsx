'use client';

import React, { useState } from 'react';

import { Id } from '@/convex/_generated/dataModel';
import { useGlobalPieceCache } from '@/hooks/useGlobalPieceCache';

import PieceDetails from '@/components/PieceDetails';
import Library from '@/components/library';

export default function PiecesPage() {
  const [selectedPieceId, setSelectedPieceId] =
    useState<Id<'piece_types'> | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  // Use global piece cache to prevent re-rendering
  const { pieces, isLoading, hasData } = useGlobalPieceCache();

  const handleCreateNew = () => {
    setSelectedPieceId(null);
    setIsCreating(true);
  };

  const handleViewPiece = (pieceId: Id<'piece_types'>) => {
    setSelectedPieceId(pieceId);
    setIsCreating(false);
  };

  const handleCloseDetails = () => {
    setSelectedPieceId(null);
    setIsCreating(false);
  };

  return (
    <div className="relative h-screen w-screen">
      {/* Always render the library component to prevent unmounting */}
      <div
        className={`absolute inset-0 transition-opacity duration-200 ${
          isCreating || selectedPieceId
            ? 'pointer-events-none opacity-0'
            : 'opacity-100'
        }`}
      >
        <Library
          title="Pieces Library"
          actionLabel="Create New"
          type="pieces"
          items={pieces}
          isLoading={isLoading && !hasData}
          onViewItem={handleViewPiece}
          onCreateNew={handleCreateNew}
        />
      </div>

      {/* Show piece details when needed */}
      {(isCreating || selectedPieceId) && (
        <div className="absolute inset-0 z-10">
          <PieceDetails
            pieceId={selectedPieceId}
            onClose={handleCloseDetails}
            onCreated={newId => {
              setSelectedPieceId(newId);
              setIsCreating(false);
            }}
          />
        </div>
      )}
    </div>
  );
}
