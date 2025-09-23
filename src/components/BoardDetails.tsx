'use client';

import { useQuery, useMutation } from 'convex/react';
import React, { useState, useCallback } from 'react';

import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { NavHeader } from './NavHeader';
import { Button } from './ui/button';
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

  // Queries and mutations
  const board = useQuery(api.boards.get, boardId ? { id: boardId } : 'skip');
  const pieces = useQuery(api.pieces.list);
  const createBoard = useMutation(api.boards.create);
  const updateBoard = useMutation(api.boards.update);
  const duplicateBoard = useMutation(api.boards.duplicate);
  const deleteBoard = useMutation(api.boards.remove);

  // Handle save from builder
  const handleSave = useCallback(
    async (boardData: any) => {
      try {
        console.log('🔍 [BOARD DETAILS] Saving board with data:', boardData);

        if (boardId) {
          // Editing existing board
          await updateBoard({ id: boardId, ...boardData });
        } else {
          // Creating new board
          await createBoard(boardData);
        }

        setIsEditModeState(false);
        onSave?.();
      } catch (error) {
        console.error('Failed to save board:', error);
        alert('Failed to save board. Please try again.');
      }
    },
    [boardId, updateBoard, createBoard, onSave]
  );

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
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-stone-600"></div>
      </div>
    );
  }

  return (
    <div className="">
      <NavHeader
        leftButton={
          isEditModeState ? (
            <Button
              onClick={() => (boardId ? setIsEditModeState(false) : onClose())}
              variant="link"
            >
              Cancel
            </Button>
          ) : (
            <button
              onClick={onClose}
              className="p-2 rounded-lg transition-colors"
              title="Back to boards library"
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
          isEditModeState ? (
            <Button onClick={handleSave} variant="link">
              Save Changes
            </Button>
          ) : (
            <div className="flex items-center gap-3">
              {onPlay && boardId && (
                <Button
                  onClick={() => onPlay(boardId)}
                  variant="link"
                  className="text-green-600 hover:text-green-700"
                >
                  Play
                </Button>
              )}
              {boardId && (
                <>
                  <Button
                    onClick={handleDuplicate}
                    variant="link"
                    className="text-blue-600 hover:text-blue-700"
                    title="Duplicate board"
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
                    title="Delete board"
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
              <Button onClick={() => setIsEditModeState(true)} variant="link">
                Edit Board
              </Button>
            </div>
          )
        }
      />

      {isEditModeState ? (
        <BoardBuilder
          board={board || undefined}
          availablePieces={pieces || []}
          onSave={handleSave}
          onCancel={() => (boardId ? setIsEditModeState(false) : onClose())}
        />
      ) : board ? (
        <BoardViewer board={board} />
      ) : null}
    </div>
  );
};

export default BoardDetails;
