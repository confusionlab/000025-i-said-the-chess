'use client';

import { useQuery } from 'convex/react';
import React, { useState } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import PieceBuilder from '@/components/PieceBuilder';
import PieceDetails from '@/components/PieceDetails';
import Library from '@/components/library';

export default function PiecesPage() {
  const [selectedPieceId, setSelectedPieceId] =
    useState<Id<'piece_types'> | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingPieceId, setEditingPieceId] =
    useState<Id<'piece_types'> | null>(null);

  const pieces = useQuery(api.pieces.list);

  const handleCreateNew = () => {
    setEditingPieceId(null);
    setShowBuilder(true);
    setSelectedPieceId(null);
  };

  const handleEditPiece = (pieceId: Id<'piece_types'>) => {
    setEditingPieceId(pieceId);
    setShowBuilder(true);
    setSelectedPieceId(null);
  };

  const handleViewPiece = (pieceId: Id<'piece_types'>) => {
    setSelectedPieceId(pieceId);
    setShowBuilder(false);
  };

  const handleCloseBuilder = () => {
    setShowBuilder(false);
    setEditingPieceId(null);
  };

  const handleCloseDetails = () => {
    setSelectedPieceId(null);
  };

  if (showBuilder) {
    return (
      <PieceBuilder
        pieceId={editingPieceId}
        onClose={handleCloseBuilder}
        onSave={handleCloseBuilder}
      />
    );
  }

  if (selectedPieceId) {
    return (
      <PieceDetails
        pieceId={selectedPieceId}
        onClose={handleCloseDetails}
        onEdit={handleEditPiece}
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
