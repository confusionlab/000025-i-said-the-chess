'use client';

import React from 'react';
import { Button } from '../ui/button';

interface PieceTagsDisplayProps {
  tags: string[];
  isEditing?: boolean;
  newTag?: string;
  availableTags?: string[];
  showSuggestions?: boolean;
  onTagAdd?: (tag: string) => void;
  onTagRemove?: (index: number) => void;
  onNewTagChange?: (tag: string) => void;
  onShowSuggestionsChange?: (show: boolean) => void;
  className?: string;
}

const PieceTagsDisplay: React.FC<PieceTagsDisplayProps> = ({
  tags,
  isEditing = false,
  newTag = '',
  availableTags = [],
  showSuggestions = false,
  onTagAdd,
  onTagRemove,
  onNewTagChange,
  onShowSuggestionsChange,
  className = ""
}) => {
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (newTag.trim() && !tags.includes(newTag.trim())) {
        onTagAdd?.(newTag.trim());
      }
    }
  };

  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onNewTagChange?.(e.target.value);
    onShowSuggestionsChange?.(true);
  };

  const handleTagInputBlur = () => {
    setTimeout(() => onShowSuggestionsChange?.(false), 150);
  };

  if (isEditing) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div>
          <h4 className="text-lg font-medium text-gray-900 mb-2">
            Piece Tags
          </h4>
          <p className="text-sm text-gray-600 mb-4">
            Add tags to categorize and filter this piece in the library.
          </p>
        </div>

        {/* Tag Input */}
        <div className="space-y-4">
          <div className="relative">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={newTag}
                  onChange={handleTagInputChange}
                  onFocus={() => onShowSuggestionsChange?.(true)}
                  onBlur={handleTagInputBlur}
                  placeholder="Enter a tag name"
                  onKeyPress={handleKeyPress}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-stone-500 focus:border-transparent"
                />

                {/* Tag Suggestions Dropdown */}
                {showSuggestions && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-40 overflow-y-auto">
                    <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-200">
                      {newTag.length === 0
                        ? `All available tags (${availableTags.length})`
                        : `${availableTags.length} suggestion${availableTags.length !== 1 ? 's' : ''} available`}
                    </div>
                    {availableTags.length > 0 ? (
                      availableTags.slice(0, 10).map(tag => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            onTagAdd?.(tag);
                            onNewTagChange?.('');
                            onShowSuggestionsChange?.(false);
                          }}
                          className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
                        >
                          {tag}
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-sm text-gray-500">
                        No matching tags found. Type to create a new tag.
                      </div>
                    )}
                  </div>
                )}
              </div>
              <Button
                onClick={() => {
                  if (newTag.trim() && !tags.includes(newTag.trim())) {
                    onTagAdd?.(newTag.trim());
                    onNewTagChange?.('');
                    onShowSuggestionsChange?.(false);
                  }
                }}
                disabled={!newTag.trim() || tags.includes(newTag.trim())}
                variant="outline"
                size="sm"
              >
                Add Tag
              </Button>
            </div>
          </div>

          {/* Current Tags */}
          {tags.length > 0 && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Current Tags ({tags.length})
              </label>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-1 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm"
                  >
                    <span>{tag}</span>
                    <button
                      onClick={() => onTagRemove?.(index)}
                      className="ml-1 text-blue-600 hover:text-blue-800"
                      type="button"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tags.length === 0 && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <p className="text-sm text-gray-500 text-center">
                No tags added yet. Add tags to help organize and filter
                this piece.
              </p>
              {availableTags && availableTags.length > 0 && (
                <p className="text-xs text-gray-400 text-center mt-2">
                  Available tags from other pieces will appear as
                  suggestions when you start typing.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // View mode
  return (
    <div className={`space-y-2 ${className}`}>
      {tags && tags.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag, index) => (
            <span
              key={index}
              className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm"
            >
              {tag}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-sm text-gray-500">No tags assigned</p>
      )}
    </div>
  );
};

export default PieceTagsDisplay;
