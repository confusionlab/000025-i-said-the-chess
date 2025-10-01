import React from 'react';

import DividerH from './DividerH';

interface NavHeaderProps {
  leftButton: React.ReactNode;
  rightButton: React.ReactNode;
  title?: string;
  buttomLine?: boolean;
  absolute?: boolean;
}

export const NavHeader: React.FC<NavHeaderProps> = ({
  leftButton,
  rightButton,
  title,
  buttomLine = false,
  absolute = true,
}) => {
  return (
    <div
      className={`h-auto w-full ${absolute ? 'absolute top-0' : 'relative'} pointer-events-none flex flex-col items-center justify-between gap-4 p-8`}
    >
      <div className="pointer-events-auto flex h-auto w-full items-center justify-between">
        <div className="pointer-events-auto">{leftButton}</div>
        {title && (
          <h2 className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-4xl font-semibold text-gray-800">
            {title}
          </h2>
        )}
        <div className="pointer-events-auto">{rightButton}</div>
      </div>
      {buttomLine && <DividerH />}
    </div>
  );
};
