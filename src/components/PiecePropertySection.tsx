'use client';

import React from 'react';
import DividerH from './DividerH';

interface PiecePropertySectionProps {
  sectionTitle: string;
  sectionCheckboxes: React.ReactNode[];
  sectionContent: React.ReactNode;
}

const PiecePropertySection = ({
  sectionTitle,
  sectionCheckboxes,
  sectionContent,
}: PiecePropertySectionProps) => {
  return (
    <div className="flex flex-col items-left justify-left gap-4 p-8">
      <DividerH />
      <h2 className="text-4xl font-bold">{sectionTitle}</h2>
      <div className="flex flex-col items-left justify-center gap-2">
        {sectionCheckboxes}
      </div>
      <div className="flex flex-col items-left justify-center gap-8">
        {sectionContent}
      </div>
    </div>
  );
};

export default PiecePropertySection;
