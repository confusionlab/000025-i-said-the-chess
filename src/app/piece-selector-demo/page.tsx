'use client';

import React, { useState } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import PieceSelectorButton from '@/components/PieceSelectorButton';

const PieceSelectorDemo: React.FC = () => {
  const [selectedPieces, setSelectedPieces] = useState<Id<'piece_types'>[]>([]);
  const [singleSelectedPiece, setSingleSelectedPiece] = useState<
    Id<'piece_types'>[]
  >([]);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="text-center">
          <h1 className="mb-4 text-3xl font-bold text-gray-900">
            Piece Selector Button Demo
          </h1>
          <p className="text-gray-600">
            Click the buttons below to open the piece selector drawer
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {/* Multiple Selection Example */}
          <div className="rounded-lg bg-white p-6 shadow-md">
            <h2 className="mb-4 text-xl font-semibold">Multiple Selection</h2>
            <p className="mb-4 text-gray-600">
              Select multiple pieces for promotion options
            </p>

            <PieceSelectorButton
              selectedPieces={selectedPieces}
              onSelectionChange={setSelectedPieces}
              allowMultiple={true}
              placeholder="Select promotion pieces"
              title="Select Promotion Pieces"
              description="Choose which pieces this piece can promote to when reaching the opposite side of the board."
              buttonVariant="outline"
              buttonSize="lg"
            />

            <div className="mt-4">
              <p className="text-sm text-gray-500">
                Selected: {selectedPieces.length} piece
                {selectedPieces.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* Single Selection Example */}
          <div className="rounded-lg bg-white p-6 shadow-md">
            <h2 className="mb-4 text-xl font-semibold">Single Selection</h2>
            <p className="mb-4 text-gray-600">
              Select a single piece for a specific role
            </p>

            <PieceSelectorButton
              selectedPieces={singleSelectedPiece}
              onSelectionChange={setSingleSelectedPiece}
              allowMultiple={false}
              placeholder="Choose a piece"
              title="Select Piece"
              description="Choose a single piece for this configuration."
              buttonVariant="default"
              buttonSize="md"
            />

            <div className="mt-4">
              <p className="text-sm text-gray-500">
                Selected: {singleSelectedPiece.length} piece
                {singleSelectedPiece.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* Custom Styling Example */}
          <div className="rounded-lg bg-white p-6 shadow-md">
            <h2 className="mb-4 text-xl font-semibold">Custom Styling</h2>
            <p className="mb-4 text-gray-600">
              Paper grey background with rounded styling
            </p>

            <PieceSelectorButton
              selectedPieces={[]}
              onSelectionChange={() => {}}
              allowMultiple={true}
              placeholder="Custom styled selector"
              buttonVariant="outline"
              buttonSize="md"
            />
          </div>

          {/* Disabled Example */}
          <div className="rounded-lg bg-white p-6 shadow-md">
            <h2 className="mb-4 text-xl font-semibold">Disabled State</h2>
            <p className="mb-4 text-gray-600">Button in disabled state</p>

            <PieceSelectorButton
              selectedPieces={[]}
              onSelectionChange={() => {}}
              allowMultiple={true}
              placeholder="Disabled selector"
              disabled={true}
            />
          </div>
        </div>

        {/* Usage Instructions */}
        <div className="rounded-lg bg-blue-50 p-6">
          <h2 className="mb-4 text-xl font-semibold text-blue-900">
            Usage Instructions
          </h2>
          <div className="space-y-2 text-blue-800">
            <p>• Click any button to open the piece selector drawer</p>
            <p>• Use search and tags to filter pieces</p>
            <p>• Select/deselect pieces by clicking on them</p>
            <p>• Use "Select All" to select all filtered pieces</p>
            <p>• Click "Done" to close the drawer and save selections</p>
            <p>
              • The button displays selected pieces and updates when clicked
              again
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PieceSelectorDemo;
