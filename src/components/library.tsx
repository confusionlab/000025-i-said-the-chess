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
  effects?: Array<{
    id: string;
    name: string;
    trigger: {
      event: string;
      condition?: any;
    };
    commands: Array<{
      command: string;
      params?: any;
    }>;
    priority?: number;
  }>;
  is_king: boolean;
  is_object_piece: boolean;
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
    color: 'white' | 'black' | 'neutral';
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
  const [activeFilter, setActiveFilter] = useState<'none' | 'search' | 'tags'>(
    'none'
  );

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

  // Get special type filters (king, object, player)
  const specialTypeFilters = useMemo(() => {
    if (type !== 'pieces' || !items) return [];
    const filters = [];

    // Check if any pieces are kings
    if (items.some((item: any) => item.is_king)) {
      filters.push('king');
    }

    // Check if any pieces are object pieces
    if (items.some((item: any) => item.is_object_piece)) {
      filters.push('object');
    }

    // Check if any pieces are player pieces (not object pieces)
    if (items.some((item: any) => !item.is_object_piece)) {
      filters.push('player');
    }

    return filters;
  }, [items, type]);

  // Filter items based on search term and selected tags
  const filteredItems = useMemo(() => {
    if (!items) return [];

    return items.filter((item: any) => {
      // Search term filter
      const matchesSearch =
        searchTerm === '' ||
        item.name.toLowerCase().includes(searchTerm.toLowerCase());

      // Separate regular tags from special type filters
      const regularTags = selectedTags.filter(
        tag => tag !== 'king' && tag !== 'object' && tag !== 'player'
      );
      const specialTypes = selectedTags.filter(
        tag => tag === 'king' || tag === 'object' || tag === 'player'
      );

      // Regular tag filter
      const matchesRegularTags =
        regularTags.length === 0 ||
        (item.tags && regularTags.some(tag => item.tags?.includes(tag)));

      // Special type filter
      const matchesSpecialTypes =
        specialTypes.length === 0 ||
        specialTypes.some(tag => {
          if (tag === 'king') return item.is_king;
          if (tag === 'object') return item.is_object_piece;
          if (tag === 'player') return !item.is_object_piece;
          return false;
        });

      return matchesSearch && matchesRegularTags && matchesSpecialTypes;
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
    setActiveFilter('none');
  };

  const toggleSearch = () => {
    if (activeFilter === 'search') {
      setActiveFilter('none');
      setSearchTerm('');
    } else {
      setActiveFilter('search');
      setSelectedTags([]); // Clear tags when switching to search
    }
  };

  const toggleTags = () => {
    if (activeFilter === 'tags') {
      setActiveFilter('none');
      setSelectedTags([]);
    } else {
      setActiveFilter('tags');
      setSearchTerm(''); // Clear search when switching to tags
    }
  };
  return (
    <div className="bg-background flex h-screen w-screen flex-col">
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
        {/* Filter Controls - only show for pieces */}
        {type === 'pieces' && items && items.length > 0 && (
          <div className="mb-6 space-y-4">
            {/* Filter Toggle Buttons */}
            <div className="flex">
              {/* Search Button */}
              <Button
                variant={activeFilter === 'search' ? 'dark' : 'link'}
                onClick={toggleSearch}
                className="flex items-center"
              >
                <svg
                  className="h-4 w-4"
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
              </Button>

              {/* Tags Button */}
              <Button
                variant={activeFilter === 'tags' ? 'dark' : 'link'}
                onClick={toggleTags}
                className="flex items-center"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                  />
                </svg>
              </Button>
            </div>

            {/* Search Input - only show when search is active */}
            {activeFilter === 'search' && (
              <div>
                <Input
                  type="text"
                  placeholder="Search pieces..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="bg-paper-grey text-md w-full border-none text-black outline-none"
                />
              </div>
            )}

            {/* Tags Filter - only show when tags is active */}
            {activeFilter === 'tags' &&
              (allTags.length > 0 || specialTypeFilters.length > 0) && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {/* Special type filters */}
                    {specialTypeFilters.map(filter => (
                      <button
                        key={filter}
                        onClick={() => handleTagToggle(filter)}
                        className={`rounded-full px-3 py-1 text-sm transition-colors ${
                          selectedTags.includes(filter)
                            ? 'bg-paper-dark text-white'
                            : 'bg-paper-grey text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        {filter.charAt(0).toUpperCase() + filter.slice(1)}
                      </button>
                    ))}
                    {/* Regular tags */}
                    {allTags.map(tag => (
                      <button
                        key={tag}
                        onClick={() => handleTagToggle(tag)}
                        className={`rounded-full px-3 py-1 text-sm transition-colors ${
                          selectedTags.includes(tag)
                            ? 'bg-paper-dark text-white'
                            : 'bg-paper-grey text-gray-700 hover:bg-gray-300'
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
            className="grid justify-items-center gap-4"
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
          <div className="py-12 text-center">
            <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-lg bg-gray-100">
              <span className="text-4xl">♟️</span>
            </div>
            <h3 className="mb-2 text-lg font-medium text-gray-900">
              {items && items.length > 0
                ? 'No pieces match your filters'
                : `No ${type} yet`}
            </h3>
            <p className="mb-6 text-gray-600">
              {items && items.length > 0
                ? 'Try adjusting your search term or selected tags'
                : `Create your first custom ${type} to get started`}
            </p>
            {items && items.length > 0 ? (
              <button
                onClick={clearFilters}
                className="rounded-lg bg-stone-600 px-6 py-2 font-medium text-white transition-colors"
              >
                Clear Filters
              </button>
            ) : (
              <button
                onClick={onCreateNew}
                className="rounded-lg bg-stone-600 px-6 py-2 font-medium text-white transition-colors"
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
