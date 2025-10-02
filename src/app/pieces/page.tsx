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

  if (isCreating || selectedPieceId) {
    return (
      <PieceDetails
        pieceId={selectedPieceId}
        onClose={handleCloseDetails}
        onCreated={newId => {
          setSelectedPieceId(newId);
          setIsCreating(false);
        }}
      />
    );
  }

  return (
    <Library
      title="Pieces Library"
      actionLabel="Create New"
      type="pieces"
      items={pieces}
      isLoading={isLoading && !hasData}
      onViewItem={handleViewPiece}
      onCreateNew={handleCreateNew}
    />
  );
}
