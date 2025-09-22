'use client';
import React from 'react';
import { NavHeader } from './NavHeader';
import BackButton from './BackButton';
import { Button } from './ui/button';
import PieceCard from './PieceCard';
import BoardCard from './BoardCard';
import { Id } from '@/convex/_generated/dataModel';

interface PieceType {
  _id: Id<'piece_types'>;
  name: string;
  movement: {
    pattern: number[][];
    infiniteRays: boolean[];
    canJump: boolean;
    firstMove?: number[][];
  };
  art_asset_id?: Id<'assets'>;
  effect_triggers: string[];
  is_king: boolean;
}

interface BoardType {
  _id: Id<'boards'>;
  _creationTime: number;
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
  metadata?: Record<string, unknown>;
}

interface LibraryProps<T extends 'pieces' | 'boards'> {
  title: string;
  actionLabel: string;
  type: T;
  items?: any[];
  onViewItem: (
    itemId: T extends 'pieces' ? Id<'piece_types'> : Id<'boards'>
  ) => void;
  onCreateNew: () => void;
}

const Library = <T extends 'pieces' | 'boards'>({
  title,
  actionLabel,
  type,
  items,
  onViewItem,
  onCreateNew,
}: LibraryProps<T>) => {
  return (
    <div className="h-screen w-screen bg-background">
      <div
        className={`sticky top-0 z-100 flex flex-col items-center h-content justify-between gap-4 mb-6 py-4`}
      >
        <NavHeader
          leftButton={<BackButton />}
          title={title}
          rightButton={
            <Button variant="link" onClick={onCreateNew}>
              {actionLabel}
            </Button>
          }
          buttomLine={true}
        />
      </div>
      <div className="container mx-auto px-4 py-8">
        {/* {type} Grid */}
        {items && items.length > 0 ? (
          <div
            className="grid gap-4 justify-items-center"
            style={{
              gridTemplateColumns:
                type === 'pieces'
                  ? 'repeat(auto-fill, minmax(144px, 1fr))'
                  : 'repeat(auto-fill, minmax(192px, 1fr))',
            }}
          >
            {items.map(item =>
              type === 'pieces' ? (
                <PieceCard
                  key={item._id}
                  piece={item as PieceType}
                  onView={() => onViewItem(item._id)}
                />
              ) : (
                <BoardCard
                  key={item._id}
                  board={item as BoardType}
                  onView={() => onViewItem(item._id)}
                />
              )
            )}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl">♟️</span>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No {type} yet
            </h3>
            <p className="text-gray-600 mb-6">
              Create your first custom {type} to get started
            </p>
            <button
              onClick={onCreateNew}
              className="bg-stone-600 text-white px-6 py-2 rounded-lg transition-colors font-medium"
            >
              Create Your First {type}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Library;
