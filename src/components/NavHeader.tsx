import React from 'react';

interface NavHeaderProps {
  leftButton: React.ReactNode;
  rightButton: React.ReactNode;
  title?: string;
  buttomLine?: boolean;
}

export const NavHeader: React.FC<NavHeaderProps> = ({
  leftButton,
  rightButton,
  title,
  buttomLine = false,
}) => {
  return (
    <div className="w-full h-auto absolute top-0 flex flex-col justify-between items-center m-1">
      <div className="w-full h-auto flex justify-between items-center">
        {leftButton}
        {title && (
          <h2 className="text-4xl font-semibold text-gray-800">{title}</h2>
        )}
        {rightButton}
      </div>
      {buttomLine && (
        <div className="w-full flex-shrink-0">
          <img src="/assets/horizontal-line.png" alt="" className="w-full" />
        </div>
      )}
    </div>
  );
};
