'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { NavHeader } from './NavHeader';
import { Button } from './ui/button';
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

  // Queries and mutations
  const piece = useQuery(api.pieces.get, pieceId ? { id: pieceId } : 'skip');
  const allPieces = useQuery(api.pieces.list);
  const allTags = useQuery(api.pieces.getAllTags, {});
  const updatePiece = useMutation(api.pieces.update);
  const createPiece = useMutation(api.pieces.create);
  const duplicatePiece = useMutation(api.pieces.duplicate);
  const deletePiece = useMutation(api.pieces.remove);

  // Handle save from builder
  const handleSave = useCallback(
    async (pieceData: any) => {
      try {
        console.log('🔍 [PIECE DETAILS] Saving piece with data:', pieceData);

        if (pieceId) {
          // Editing existing piece
          await updatePiece({
            id: pieceId,
            ...pieceData,
          });
          setIsEditMode(false);
        } else {
          // Creating new piece
          const newId = await createPiece(pieceData);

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
    },
    [pieceId, updatePiece, createPiece, onCreated, onClose]
  );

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
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-stone-600"></div>
      </div>
    );
  }

  return (
    <div className="">
      <NavHeader
        leftButton={
          isEditMode ? (
            <Button
              onClick={() => (pieceId ? setIsEditMode(false) : onClose())}
              variant="link"
            >
              Cancel
            </Button>
          ) : (
            <button
              onClick={onClose}
              className="p-2 rounded-lg transition-colors"
              title="Back to pieces library"
            >
              <svg
                className="w-5 h-5"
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
          )
        }
        rightButton={
          isEditMode ? null : (
            <div className="flex items-center gap-3">
              {pieceId && (
                <>
                  <Button
                    onClick={handleDuplicate}
                    variant="link"
                    className="text-blue-600 hover:text-blue-700"
                    title="Duplicate piece"
                  >
                    <svg
                      className="w-4 h-4"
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
                    onClick={handleDelete}
                    variant="link"
                    className="text-red-600 hover:text-red-700"
                    title="Delete piece"
                  >
                    <svg
                      className="w-4 h-4"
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
                </>
              )}
              <Button onClick={() => setIsEditMode(true)} variant="link">
                Edit Piece
              </Button>
            </div>
          )
        }
      />

      {isEditMode ? (
        <PieceBuilder
          piece={piece || undefined}
          availablePieces={allPieces || []}
          availableTags={allTags || []}
          onSave={handleSave}
          onCancel={() => (pieceId ? setIsEditMode(false) : onClose())}
        />
      ) : piece ? (
        <PieceViewer
          piece={piece}
          onEdit={() => setIsEditMode(true)}
          onDuplicate={handleDuplicate}
          onDelete={handleDelete}
        />
      ) : null}
    </div>
  );
};

export default PieceDetails;
