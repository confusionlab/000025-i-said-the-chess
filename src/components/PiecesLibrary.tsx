'use client';

import { useQuery } from 'convex/react';
import React, { useState } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

import PieceBuilder from './PieceBuilder';
import PieceCard from './PieceCard';
import PieceDetails from './PieceDetails';

interface PiecesLibraryProps {
  className?: string;
}

const PiecesLibrary: React.FC<PiecesLibraryProps> = ({ className }) => {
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
        onSave={() => {
          handleCloseBuilder();
        }}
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
    <div className={className}>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200">
            Your Pieces
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Create and manage custom chess pieces
          </p>
        </div>

        <div className="flex items-center gap-4">
          {/* Create New Button */}
          <button
            onClick={handleCreateNew}
            className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Create New Piece
          </button>
        </div>
      </div>

      {/* Pieces Grid */}
      {pieces && pieces.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {pieces.map(piece => (
            <PieceCard
              key={piece._id}
              piece={piece}
              onView={() => handleViewPiece(piece._id)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center mx-auto mb-4">
            <span className="text-4xl">♟️</span>
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            No pieces yet
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Create your first custom piece to get started
          </p>
          <button
            onClick={handleCreateNew}
            className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2 rounded-lg transition-colors font-medium"
          >
            Create Your First Piece
          </button>
        </div>
      )}
    </div>
  );
};

export default PiecesLibrary;
