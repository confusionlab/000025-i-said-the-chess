'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import BoardViewer from './BoardViewer';
import BoardBuilder from './BoardBuilder';

interface BoardDetailsProps {
  boardId: Id<'boards'> | null;
  onClose: () => void;
  onPlay?: (boardId: Id<'boards'>) => void;
  onSave?: () => void;
  isEditMode?: boolean;
}

const BoardDetails: React.FC<BoardDetailsProps> = ({
  boardId,
  onClose,
  onPlay,
  onSave,
  isEditMode = false,
}) => {
  // Edit mode state - automatically enter edit mode for creation
  const [isEditModeState, setIsEditModeState] = useState(
    isEditMode || !boardId
  );

  // State to hold current board data from builder
  const [currentBoardData, setCurrentBoardData] = useState<any>(null);

  // Queries and mutations
  const board = useQuery(api.boards.get, boardId ? { id: boardId } : 'skip');
  const pieces = useQuery(api.pieces.list);
  const createBoard = useMutation(api.boards.create);
  const updateBoard = useMutation(api.boards.update);
  const duplicateBoard = useMutation(api.boards.duplicate);
  const deleteBoard = useMutation(api.boards.remove);

  // Handle save from builder
  const handleSave = useCallback(async () => {
    if (!currentBoardData) return;

    try {
      console.log(
        '🔍 [BOARD DETAILS] Saving board with data:',
        currentBoardData
      );

      if (boardId) {
        // Editing existing board
        await updateBoard({ id: boardId, ...currentBoardData });
      } else {
        // Creating new board
        await createBoard(currentBoardData);
      }

      setIsEditModeState(false);
      onSave?.();
    } catch (error) {
      console.error('Failed to save board:', error);
      alert('Failed to save board. Please try again.');
    }
  }, [boardId, currentBoardData, updateBoard, createBoard, onSave]);

  // Handle duplicate
  const handleDuplicate = useCallback(async () => {
    if (!boardId) return;

    try {
      await duplicateBoard({ id: boardId });
      alert('Board duplicated successfully!');
      onSave?.(); // Refresh the library
    } catch (error) {
      console.error('Error duplicating board:', error);
      alert('Failed to duplicate board. Please try again.');
    }
  }, [boardId, duplicateBoard, onSave]);

  // Handle delete
  const handleDelete = useCallback(async () => {
    if (!boardId) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${board?.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await deleteBoard({ id: boardId });
      alert('Board deleted successfully!');
      onClose(); // Close the details view
    } catch (error) {
      console.error('Error deleting board:', error);
      alert('Failed to delete board. Please try again.');
    }
  }, [boardId, board?.name, deleteBoard, onClose]);

  if (!isEditModeState && !board) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-stone-600"></div>
      </div>
    );
  }

  return (
    <div className="">
      {isEditModeState ? (
        <BoardBuilder
          board={board || undefined}
          availablePieces={pieces || []}
          onDataChange={setCurrentBoardData}
          onSave={handleSave}
          onCancel={() => (boardId ? setIsEditModeState(false) : onClose())}
        />
      ) : board ? (
        <BoardViewer
          board={board}
          availablePieces={pieces || []}
          onPlay={onPlay}
          onEdit={() => setIsEditModeState(true)}
          onDuplicate={handleDuplicate}
          onDelete={handleDelete}
          onClose={onClose}
        />
      ) : null}
    </div>
  );
};

export default BoardDetails;
