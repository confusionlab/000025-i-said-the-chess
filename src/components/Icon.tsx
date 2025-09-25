'use client';

import React from 'react';

export type IconName =
  | 'trash'
  | 'duplicate'
  | 'edit'
  | 'search'
  | 'tag'
  | 'back'
  | 'home'
  | 'question'
  | 'crown'
  | 'circle-b'
  | 'circle-w'
  | 'checkbox-check'
  | 'checkbox-uncheck'
  | 'horizontal-line'
  | 'boards'
  | 'pieces';

interface IconProps {
  name: IconName;
  className?: string;
  alt?: string;
}

const Icon: React.FC<IconProps> = ({ name, className = 'h-5 w-5', alt }) => {
  return (
    <img
      src={`/assets/${name}.png`}
      alt={alt || name}
      className={className + 'aspect-square'}
    />
  );
};

export default Icon;
