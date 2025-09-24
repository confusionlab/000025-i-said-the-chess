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
    <div className="items-left justify-left flex flex-col gap-4 p-8">
      <DividerH />
      <h2 className="text-4xl font-bold">{sectionTitle}</h2>
      <div className="items-left flex flex-col justify-center gap-2">
        {sectionCheckboxes}
      </div>
      <div className="items-left flex flex-col justify-center gap-8">
        {sectionContent}
      </div>
    </div>
  );
};

export default PiecePropertySection;
