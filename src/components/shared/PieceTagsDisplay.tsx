'use client';

import React, { useState } from 'react';
import {
  Tags,
  TagsContent,
  TagsEmpty,
  TagsGroup,
  TagsInput,
  TagsItem,
  TagsList,
  TagsTrigger,
  TagsValue,
} from '@/components/ui/tags';
import { CheckIcon, PlusIcon } from 'lucide-react';

interface PieceTagsDisplayProps {
  tags: string[];
  isEditing?: boolean;
  availableTags?: string[];
  onTagAdd?: (tag: string) => void;
  onTagRemove?: (index: number) => void;
  className?: string;
}

const PieceTagsDisplay: React.FC<PieceTagsDisplayProps> = ({
  tags,
  isEditing = false,
  availableTags = [],
  onTagAdd,
  onTagRemove,
  className = 'w-fit  bg-paper-grey rounded-md',
}) => {
  const [newTag, setNewTag] = useState<string>('');

  // Create tag options from available tags, excluding already selected ones
  const tagOptions = availableTags
    .filter(tag => !tags.includes(tag))
    .map(tag => ({ id: tag, label: tag }));

  const handleRemove = (value: string) => {
    if (!tags.includes(value)) {
      return;
    }
    const index = tags.indexOf(value);
    onTagRemove?.(index);
  };

  const handleSelect = (value: string) => {
    if (tags.includes(value)) {
      handleRemove(value);
      return;
    }
    onTagAdd?.(value);
  };

  const handleCreateTag = () => {
    if (
      newTag.trim() &&
      !tags.includes(newTag.trim()) &&
      !availableTags.includes(newTag.trim())
    ) {
      onTagAdd?.(newTag.trim());
      setNewTag('');
    }
  };

  if (isEditing) {
    return (
      <div className={`space-y-4 ${className} max-w-[400px]`}>
        <Tags className="w-full max-w-full">
          <TagsTrigger className="border-none">
            {tags.map(tag => (
              <TagsValue
                key={tag}
                onRemove={() => handleRemove(tag)}
                className="bg-paper text-md"
              >
                {tag}
              </TagsValue>
            ))}
          </TagsTrigger>
          <TagsContent className={`${className} border-none`}>
            <TagsInput onValueChange={setNewTag} placeholder="Search tag..." />
            <TagsList>
              <TagsEmpty>
                {newTag.trim() && (
                  <button
                    className="mx-auto flex cursor-pointer items-center gap-2"
                    onClick={handleCreateTag}
                    type="button"
                  >
                    <PlusIcon className="text-muted-foreground" size={14} />
                    Create new tag: {newTag}
                  </button>
                )}
              </TagsEmpty>
              <TagsGroup>
                {tagOptions.map(tag => (
                  <TagsItem key={tag.id} onSelect={handleSelect} value={tag.id}>
                    {tag.label}
                    {tags.includes(tag.id) && (
                      <CheckIcon className="text-muted-foreground" size={14} />
                    )}
                  </TagsItem>
                ))}
              </TagsGroup>
            </TagsList>
          </TagsContent>
        </Tags>
      </div>
    );
  }

  // View mode
  return (
    <div className={`max-w-[400px] space-y-2 p-2`}>
      {tags && tags.length > 0 ? (
        <div className="flex flex-wrap justify-center gap-2">
          {tags.map((tag, index) => (
            <span
              key={index}
              className="text-md text-foreground bg-paper-grey rounded-full px-3 py-1"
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
