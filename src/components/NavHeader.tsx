import React from 'react';

interface NavHeaderProps {
  leftButton: React.ReactNode;
  rightButton: React.ReactNode;
}

export const NavHeader: React.FC<NavHeaderProps> = ({
  leftButton,
  rightButton,
}) => {
  return (
    <div className="w-full h-auto absolute top-0 flex justify-between items-center m-1">
      {leftButton}
      {rightButton}
    </div>
  );
};
