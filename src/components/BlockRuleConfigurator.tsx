'use client';

import { useState } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { SelectWithVariable } from '@/components/SelectWithVariable';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import PieceSelectorButton from '@/components/PieceSelectorButton';

interface BlockRuleConfiguratorProps {
  className?: string;
  // Optional props to connect to external state
  conditionValue?: string;
  onConditionChange?: (value: string) => void;
  selectedPiece?: Id<'piece_types'>[];
  onSelectedPieceChange?: (pieces: Id<'piece_types'>[]) => void;
  selectedPiecesMultiple?: Id<'piece_types'>[];
  onSelectedPiecesMultipleChange?: (pieces: Id<'piece_types'>[]) => void;
  numberValue?: string;
  onNumberValueChange?: (value: string) => void;
  blockValue?: string;
  onBlockValueChange?: (value: string) => void;
  selectedBlockPieces?: Id<'piece_types'>[];
  onSelectedBlockPiecesChange?: (
    pieces: Id<'piece_types'>[],
    selectionType?:
      | 'all'
      | 'all_player_pieces'
      | 'all_object_pieces'
      | 'specific'
  ) => void;
  blockSelectionType?:
    | 'all'
    | 'all_player_pieces'
    | 'all_object_pieces'
    | 'specific';
  selectedExceptPieces?: Id<'piece_types'>[];
  onSelectedExceptPiecesChange?: (pieces: Id<'piece_types'>[]) => void;
  // Delete functionality
  onDelete?: () => void;
  showDeleteButton?: boolean;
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
  conditionValue: externalConditionValue,
  onConditionChange,
  selectedPiece: externalSelectedPiece,
  onSelectedPieceChange,
  selectedPiecesMultiple: externalSelectedPiecesMultiple,
  onSelectedPiecesMultipleChange,
  numberValue: externalNumberValue,
  onNumberValueChange,
  blockValue: externalBlockValue,
  onBlockValueChange,
  selectedBlockPieces: externalSelectedBlockPieces,
  onSelectedBlockPiecesChange,
  blockSelectionType,
  selectedExceptPieces: externalSelectedExceptPieces,
  onSelectedExceptPiecesChange,
  onDelete,
  showDeleteButton = false,
}: BlockRuleConfiguratorProps) {
  // Internal state (used when no external props provided)
  const [internalConditionValue, setInternalConditionValue] =
    useState<string>('always');
  const [internalSelectedPiece, setInternalSelectedPiece] = useState<
    Id<'piece_types'>[]
  >([]);
  const [internalSelectedPiecesMultiple, setInternalSelectedPiecesMultiple] =
    useState<Id<'piece_types'>[]>([]);
  const [internalNumberValue, setInternalNumberValue] = useState<string>('1');
  const [internalBlockValue, setInternalBlockValue] =
    useState<string>('attacker');
  const [internalSelectedBlockPieces, setInternalSelectedBlockPieces] =
    useState<Id<'piece_types'>[]>([]);
  const [internalSelectedExceptPieces, setInternalSelectedExceptPieces] =
    useState<Id<'piece_types'>[]>([]);

  // Use external props if provided, otherwise use internal state
  const conditionValue = externalConditionValue ?? internalConditionValue;
  const setConditionValue = onConditionChange ?? setInternalConditionValue;
  const selectedPiece = externalSelectedPiece ?? internalSelectedPiece;
  const setSelectedPiece = onSelectedPieceChange ?? setInternalSelectedPiece;
  const selectedPiecesMultiple =
    externalSelectedPiecesMultiple ?? internalSelectedPiecesMultiple;
  const setSelectedPiecesMultiple =
    onSelectedPiecesMultipleChange ?? setInternalSelectedPiecesMultiple;
  const numberValue = externalNumberValue ?? internalNumberValue;
  const setNumberValue = onNumberValueChange ?? setInternalNumberValue;
  const blockValue = externalBlockValue ?? internalBlockValue;
  const setBlockValue = onBlockValueChange ?? setInternalBlockValue;
  const selectedBlockPieces =
    externalSelectedBlockPieces ?? internalSelectedBlockPieces;

  const setSelectedBlockPieces = (
    pieces: Id<'piece_types'>[],
    selectionType?:
      | 'all'
      | 'all_player_pieces'
      | 'all_object_pieces'
      | 'specific'
  ) => {
    if (onSelectedBlockPiecesChange) {
      onSelectedBlockPiecesChange(pieces, selectionType);
    } else {
      setInternalSelectedBlockPieces(pieces);
    }
  };
  const selectedExceptPieces =
    externalSelectedExceptPieces ?? internalSelectedExceptPieces;
  const setSelectedExceptPieces = (pieces: Id<'piece_types'>[]) => {
    if (onSelectedExceptPiecesChange) {
      onSelectedExceptPiecesChange(pieces);
    } else {
      setInternalSelectedExceptPieces(pieces);
    }
  };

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
            givenFilter={{ objects: true }}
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
              className="w-14 text-center"
            />
            <PieceSelectorButton
              selectedPieces={selectedPiece}
              onSelectionChange={setSelectedPiece}
              allowMultiple={false}
              placeholder="Select piece"
              title="Select Piece"
              description="Choose a single piece for this condition."
              givenFilter={{ objects: true }}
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
            givenFilter={{ objects: true }}
          />
        );

      default:
        return null; // No condition selected, so no children needed
    }
  };
  return (
    <div
      className={`bg-paper relative flex flex-col gap-4 rounded-4xl p-9 ${className}`}
      style={{
        background: 'url("/assets/felt-paper-grey.jpg") repeat',
      }}
    >
      {showDeleteButton && onDelete && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          className="absolute top-4 right-4 h-8 w-8 text-red-500 hover:bg-red-50 hover:text-red-700"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </Button>
      )}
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
            selectionType={blockSelectionType}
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
            disableBulkSelections={true}
          />
        </div>
      </div>
    </div>
  );
}
