import React from 'react';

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
      className={`w-full h-auto ${absolute ? 'absolute top-0' : 'relative'} flex flex-col justify-between items-center gap-4 p-8`}
    >
      <div className="w-full h-auto flex justify-between items-center">
        {leftButton}
        {title && (
          <h2 className="text-4xl font-semibold text-gray-800 absolute left-1/2 -translate-x-1/2">
            {title}
          </h2>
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
