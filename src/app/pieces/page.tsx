'use client';

import { useQuery } from 'convex/react';
import React, { useState } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import PieceDetails from '@/components/PieceDetails';
import Library from '@/components/library';

export default function PiecesPage() {
  const [selectedPieceId, setSelectedPieceId] =
    useState<Id<'piece_types'> | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const pieces = useQuery(api.pieces.list);

  const handleCreateNew = () => {
    setSelectedPieceId(null);
    setIsCreating(true);
  };

  const handleEditPiece = (pieceId: Id<'piece_types'>) => {
    setSelectedPieceId(pieceId);
    setIsCreating(false);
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
      onViewItem={handleViewPiece}
      onCreateNew={handleCreateNew}
    />
  );
}
