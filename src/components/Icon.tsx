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
  | 'pieces'
  | 'arrow-up'
  | 'arrow-down'
  | 'x';

interface IconProps {
  name: IconName;
  className?: string;
  alt?: string;
}

const Icon: React.FC<IconProps> = ({ name, className = 'h-6 w-6', alt }) => {
  return (
    <img
      src={`/assets/${name}.png`}
      alt={alt || name}
      className={`${className} aspect-square object-contain`}
    />
  );
};

export default Icon;
