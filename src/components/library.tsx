'use client';
import React, { useState, useMemo } from 'react';
import { NavHeader } from './NavHeader';
import BackButton from './BackButton';
import { Button } from './ui/button';
import { Input } from './ui/input';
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
  tags?: string[];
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
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Get all unique tags from pieces
  const allTags = useMemo(() => {
    if (type !== 'pieces' || !items) return [];
    const tags = new Set<string>();
    items.forEach((item: any) => {
      if (item.tags) {
        item.tags.forEach((tag: string) => tags.add(tag));
      }
    });
    return Array.from(tags).sort();
  }, [items, type]);

  // Filter items based on search term and selected tags
  const filteredItems = useMemo(() => {
    if (!items) return [];

    return items.filter((item: any) => {
      // Search term filter
      const matchesSearch =
        searchTerm === '' ||
        item.name.toLowerCase().includes(searchTerm.toLowerCase());

      // Tag filter
      const matchesTags =
        selectedTags.length === 0 ||
        (item.tags && selectedTags.some(tag => item.tags?.includes(tag)));

      return matchesSearch && matchesTags;
    });
  }, [items, searchTerm, selectedTags]);

  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedTags([]);
  };
  return (
    <div className="h-screen w-screen bg-background flex flex-col">
      <NavHeader
        leftButton={<BackButton />}
        title={title}
        rightButton={
          <Button variant="link" onClick={onCreateNew}>
            {actionLabel}
          </Button>
        }
        buttomLine={true}
        absolute={false}
      />
      <div className="container mx-auto px-4 py-8">
        {/* Filters - only show for pieces */}
        {type === 'pieces' && items && items.length > 0 && (
          <div className="mb-6 space-y-4">
            {/* Search */}
            <div className="flex gap-4">
              <Input
                type="text"
                placeholder="Search pieces..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="flex-1"
              />
              {(searchTerm || selectedTags.length > 0) && (
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  className="whitespace-nowrap"
                >
                  Clear Filters
                </Button>
              )}
            </div>

            {/* Tags */}
            {allTags.length > 0 && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Filter by tags:
                </label>
                <div className="flex flex-wrap gap-2">
                  {allTags.map(tag => (
                    <button
                      key={tag}
                      onClick={() => handleTagToggle(tag)}
                      className={`px-3 py-1 rounded-full text-sm transition-colors ${
                        selectedTags.includes(tag)
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* {type} Grid */}
        {filteredItems && filteredItems.length > 0 ? (
          <div
            className="grid gap-4 justify-items-center"
            style={{
              gridTemplateColumns:
                type === 'pieces'
                  ? 'repeat(auto-fill, minmax(144px, 1fr))'
                  : 'repeat(auto-fill, minmax(192px, 1fr))',
            }}
          >
            {filteredItems.map(item =>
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
              {items && items.length > 0
                ? 'No pieces match your filters'
                : `No ${type} yet`}
            </h3>
            <p className="text-gray-600 mb-6">
              {items && items.length > 0
                ? 'Try adjusting your search term or selected tags'
                : `Create your first custom ${type} to get started`}
            </p>
            {items && items.length > 0 ? (
              <button
                onClick={clearFilters}
                className="bg-stone-600 text-white px-6 py-2 rounded-lg transition-colors font-medium"
              >
                Clear Filters
              </button>
            ) : (
              <button
                onClick={onCreateNew}
                className="bg-stone-600 text-white px-6 py-2 rounded-lg transition-colors font-medium"
              >
                Create Your First {type}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Library;
