'use client';

import { useState } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { SelectWithVariable } from '@/components/SelectWithVariable';
import { Input } from '@/components/ui/input';
import PieceSelectorButton from '@/components/PieceSelectorButton';

interface BlockRuleConfiguratorProps {
  className?: string;
}

const conditionOptions = [
  {
    value: 'always',
    label: 'Always',
    displayLabel: 'Always',
  },
  {
    value: 'hasCarriedObject',
    label: 'I have object',
    displayLabel: 'I have object',
  },
  {
    value: 'hasMoreThanNumberOfCarriedObjects',
    label: 'I have more than # number of objects',
    displayLabel: 'I have more than',
  },
  {
    value: 'hasAnyOfObjects',
    label: 'I have any of objects',
    displayLabel: 'I have any of objects',
  },
  {
    value: 'lacksCarriedObject',
    label: "I don't have object",
    displayLabel: "I don't have object",
  },
  {
    value: 'doesntHaveMoreThanNumberOfObjects',
    label: "I don't have more than # number of objects",
    displayLabel: "I don't have more than",
  },
  {
    value: 'doesntHaveAnyOfObjects',
    label: "I don't have any of objects",
    displayLabel: "I don't have any of objects",
  },
];

const blockOptions = [
  {
    value: 'attacker',
    label: 'Me from capturing',
    displayLabel: 'Me from capturing',
  },
  {
    value: 'defender',
    label: 'Me from getting captured by',
    displayLabel: 'Me from getting captured by',
  },
];

export function BlockRuleConfigurator({
  className = '',
}: BlockRuleConfiguratorProps) {
  // State for condition and piece selections
  const [conditionValue, setConditionValue] = useState<string>('always');
  const [selectedPiece, setSelectedPiece] = useState<Id<'piece_types'>[]>([]);
  const [selectedPiecesMultiple, setSelectedPiecesMultiple] = useState<
    Id<'piece_types'>[]
  >([]);
  const [numberValue, setNumberValue] = useState<string>('1');
  const [blockValue, setBlockValue] = useState<string>('attacker');
  // Separate state for "Then block" section
  const [selectedBlockPieces, setSelectedBlockPieces] = useState<
    Id<'piece_types'>[]
  >([]);
  // Separate state for "Except" section
  const [selectedExceptPieces, setSelectedExceptPieces] = useState<
    Id<'piece_types'>[]
  >([]);

  // Function to render appropriate children based on selection
  const renderConditionChildren = () => {
    switch (conditionValue) {
      case 'always':
        return null; // No condition, so no children needed
      case 'hasCarriedObject':
      case 'lacksCarriedObject':
        return (
          <PieceSelectorButton
            selectedPieces={selectedPiece}
            onSelectionChange={setSelectedPiece}
            allowMultiple={false}
            placeholder="Select piece"
            title="Select Piece"
            description="Choose a single piece for this condition."
            filterByObjects={true}
          />
        );

      case 'hasMoreThanNumberOfCarriedObjects':
      case 'doesntHaveMoreThanNumberOfObjects':
        return (
          <>
            <Input
              type="number"
              variant="prop"
              value={numberValue}
              onChange={e => setNumberValue(e.target.value)}
              placeholder="Number"
            />
            <PieceSelectorButton
              selectedPieces={selectedPiece}
              onSelectionChange={setSelectedPiece}
              allowMultiple={false}
              placeholder="Select piece"
              title="Select Piece"
              description="Choose a single piece for this condition."
              filterByObjects={true}
            />
          </>
        );

      case 'hasAnyOfObjects':
      case 'doesntHaveAnyOfObjects':
        return (
          <PieceSelectorButton
            selectedPieces={selectedPiecesMultiple}
            onSelectionChange={setSelectedPiecesMultiple}
            allowMultiple={true}
            placeholder="Select pieces"
            title="Select Pieces"
            description="Choose multiple pieces for this condition."
            filterByObjects={true}
          />
        );

      default:
        return null; // No condition selected, so no children needed
    }
  };
  return (
    <div
      className={`bg-paper flex flex-col gap-4 rounded-4xl p-9 ${className}`}
      style={{
        background: 'url("/assets/felt-paper-grey.jpg") repeat',
      }}
    >
      <div className="flex items-center justify-start gap-4">
        <p className="text-lg font-semibold whitespace-nowrap">If</p>
        <SelectWithVariable
          value={conditionValue}
          onValueChange={setConditionValue}
          placeholder={conditionOptions[0]?.label || 'Select condition'}
          options={conditionOptions}
          variant="bright"
        >
          {renderConditionChildren()}
        </SelectWithVariable>
      </div>
      <div className="flex items-center justify-start gap-4">
        <p className="text-lg font-semibold whitespace-nowrap">Then block</p>
        <SelectWithVariable
          value={blockValue}
          onValueChange={setBlockValue}
          placeholder={blockOptions[0]?.label || 'Select block type'}
          options={blockOptions}
          variant="bright"
        >
          <PieceSelectorButton
            selectedPieces={selectedBlockPieces}
            onSelectionChange={setSelectedBlockPieces}
            allowMultiple={true}
            placeholder="Select pieces"
            title="Select Pieces"
            description="Choose multiple pieces for this block rule."
          />
        </SelectWithVariable>
      </div>
      <div className="flex items-center justify-start gap-4">
        <p className="text-lg font-semibold whitespace-nowrap">Except</p>
        <div className="bg-paper flex h-full w-fit items-center justify-center rounded-full bg-stone-100 px-2 py-1.5">
          <PieceSelectorButton
            selectedPieces={selectedExceptPieces}
            onSelectionChange={setSelectedExceptPieces}
            allowMultiple={true}
            placeholder="Select pieces"
            title="Select Pieces"
            description="Choose multiple pieces for exceptions to this block rule."
          />
        </div>
      </div>
    </div>
  );
}
