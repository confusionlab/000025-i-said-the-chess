'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { useGlobalPieceCache } from '@/hooks/useGlobalPieceCache';
import PieceViewer from './PieceViewer';
import PieceBuilder from './PieceBuilder';

interface PieceDetailsProps {
  pieceId: Id<'piece_types'> | null;
  onClose: () => void;
  onCreated?: (id: Id<'piece_types'>) => void;
}

const PieceDetails: React.FC<PieceDetailsProps> = ({
  pieceId,
  onClose,
  onCreated,
}) => {
  // Edit mode state - automatically enter edit mode for creation
  const [isEditMode, setIsEditMode] = useState(!pieceId);
  // Current piece data for saving
  const [currentPieceData, setCurrentPieceData] = useState<any>(null);

  // Queries and mutations
  const piece = useQuery(api.pieces.get, pieceId ? { id: pieceId } : 'skip');
  const { pieces: allPieces } = useGlobalPieceCache();
  const allTags = useQuery(api.pieces.getAllTags, {});
  const updatePiece = useMutation(api.pieces.update);
  const createPiece = useMutation(api.pieces.create);
  const duplicatePiece = useMutation(api.pieces.duplicate);
  const deletePiece = useMutation(api.pieces.remove);

  // Handle save
  const handleSave = useCallback(async () => {
    if (!currentPieceData) return;

    try {
      console.log(
        '🔍 [PIECE DETAILS] Saving piece with data:',
        currentPieceData
      );

      if (pieceId) {
        // Editing existing piece
        await updatePiece({
          id: pieceId,
          ...currentPieceData,
        });
        setIsEditMode(false);
      } else {
        // Creating new piece
        const newId = await createPiece(currentPieceData);

        // If parent wants to continue editing/viewing the created piece, notify with ID
        if (onCreated && newId) {
          onCreated(newId as Id<'piece_types'>);
          // Switch to view mode for newly created piece
          setIsEditMode(false);
          return;
        }

        // For new piece creation, return to library
        onClose();
      }
    } catch (error) {
      console.error('Failed to save piece:', error);
      alert('Failed to save piece. Please try again.');
    }
  }, [pieceId, currentPieceData, updatePiece, createPiece, onCreated, onClose]);

  // Handle duplicate
  const handleDuplicate = useCallback(async () => {
    if (!pieceId) return;

    try {
      await duplicatePiece({ id: pieceId });
      alert('Piece duplicated successfully!');
      onClose(); // Close the details view to show the updated library
    } catch (error) {
      console.error('Error duplicating piece:', error);
      alert('Failed to duplicate piece. Please try again.');
    }
  }, [pieceId, duplicatePiece, onClose]);

  // Handle delete
  const handleDelete = useCallback(async () => {
    if (!pieceId) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${piece?.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await deletePiece({ id: pieceId });
      alert('Piece deleted successfully!');
      onClose(); // Close the details view
    } catch (error) {
      console.error('Error deleting piece:', error);
      alert('Failed to delete piece. Please try again.');
    }
  }, [pieceId, piece?.name, deletePiece, onClose]);

  if (pieceId && !piece) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-stone-600"></div>
      </div>
    );
  }

  return (
    <div className="">
      {isEditMode ? (
        <PieceBuilder
          piece={piece || undefined}
          availableTags={allTags || []}
          onDataChange={setCurrentPieceData}
          onSave={handleSave}
          onCancel={() => (pieceId ? setIsEditMode(false) : onClose())}
        />
      ) : piece ? (
        <PieceViewer
          piece={piece}
          onEdit={() => setIsEditMode(true)}
          onDuplicate={handleDuplicate}
          onDelete={handleDelete}
          onClose={onClose}
        />
      ) : null}
    </div>
  );
};

export default PieceDetails;
