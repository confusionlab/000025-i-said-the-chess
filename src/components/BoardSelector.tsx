/**
 * Board Selector Component
 * Allows users to choose a board from the library to start a game
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

interface BoardSelectorProps {
  onBoardSelected: (boardId: Id<'boards'>) => void;
  onCancel: () => void;
}

interface Board {
  _id: Id<'boards'>;
  name: string;
  size: {
    rows: number;
    cols: number;
  };
  layout: Array<{
    square: string;
    piece_type_id: Id<'piece_types'>;
    color: 'white' | 'black';
    initial_status?: string;
  }>;
  promotion_rules?: Record<string, string[]>;
  metadata?: any;
}

const BoardSelector: React.FC<BoardSelectorProps> = ({
  onBoardSelected,
  onCancel,
}) => {
  const [selectedBoardId, setSelectedBoardId] = useState<Id<'boards'> | null>(
    null
  );
  const [searchTerm, setSearchTerm] = useState('');

  // Load boards from Convex
  const boards = useQuery(api.boards.list) || [];

  // Filter boards based on search term
  const filteredBoards = boards.filter((board: Board) =>
    board.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleBoardSelect = (boardId: Id<'boards'>) => {
    setSelectedBoardId(boardId);
  };

  const handleStartGame = () => {
    if (selectedBoardId) {
      onBoardSelected(selectedBoardId);
    }
  };

  return (
    <div className="board-selector">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4">
          Choose a Board
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mb-4">
          Select a board configuration to start your game
        </p>

        {/* Search input */}
        <div className="relative mb-4">
          <input
            type="text"
            placeholder="Search boards..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          />
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            <svg
              className="h-5 w-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Boards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {filteredBoards.map((board: Board) => (
          <div
            key={board._id}
            onClick={() => handleBoardSelect(board._id)}
            className={`p-4 border-2 rounded-lg cursor-pointer transition-all duration-200 ${
              selectedBoardId === board._id
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20'
                : 'border-gray-200 dark:border-gray-700 hover:border-amber-300 dark:hover:border-amber-600'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-gray-800 dark:text-gray-200">
                {board.name}
              </h3>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {board.size.rows}×{board.size.cols}
              </span>
            </div>

            <div className="text-sm text-gray-600 dark:text-gray-400">
              <p>Pieces: {board.layout.length}</p>
              <p>
                Promotion rules:{' '}
                {board.promotion_rules
                  ? Object.keys(board.promotion_rules).length
                  : 0}
              </p>
            </div>

            {/* Board preview */}
            <div
              className="mt-3 grid gap-1"
              style={{
                gridTemplateColumns: `repeat(${board.size.cols}, 1fr)`,
                maxWidth: '120px',
              }}
            >
              {Array.from(
                { length: board.size.rows * board.size.cols },
                (_, i) => {
                  const row = Math.floor(i / board.size.cols);
                  const col = i % board.size.cols;
                  const square =
                    String.fromCharCode(97 + col) + (board.size.rows - row);
                  const piece = board.layout.find(p => p.square === square);

                  return (
                    <div
                      key={i}
                      className={`w-3 h-3 rounded-sm ${
                        (row + col) % 2 === 0
                          ? 'bg-amber-100 dark:bg-amber-800'
                          : 'bg-amber-200 dark:bg-amber-700'
                      }`}
                      title={
                        piece ? `${piece.color} piece on ${square}` : square
                      }
                    />
                  );
                }
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredBoards.length === 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {searchTerm
              ? 'No boards found matching your search.'
              : 'No boards available.'}
          </p>
          <p className="text-sm text-gray-400 dark:text-gray-500">
            Create a board in the Boards Library to get started.
          </p>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex justify-end gap-3">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleStartGame}
          disabled={!selectedBoardId}
          className="px-6 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          Start Game
        </button>
      </div>
    </div>
  );
};

export default BoardSelector;
