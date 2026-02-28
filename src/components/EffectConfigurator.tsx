'use client';

import { useState, useEffect, useRef } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { SelectWithVariable } from '@/components/SelectWithVariable';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import PieceSelectorButton from '@/components/PieceSelectorButton';
import Icon from '@/components/Icon';

interface EffectConfiguratorProps {
  className?: string;
  // Optional props to connect to external state
  whenValue?: string;
  onWhenChange?: (value: string) => void;
  selectedWhenPieces?: Id<'piece_types'>[];
  onSelectedWhenPiecesChange?: (
    pieces: Id<'piece_types'>[],
    selectionType?:
      | 'all'
      | 'all_player_pieces'
      | 'all_object_pieces'
      | 'specific'
  ) => void;
  whenSelectionType?:
    | 'all'
    | 'all_player_pieces'
    | 'all_object_pieces'
    | 'specific';
  conditionValue?: string;
  onConditionChange?: (value: string) => void;
  selectedPiece?: Id<'piece_types'>[];
  onSelectedPieceChange?: (value: Id<'piece_types'>[]) => void;
  selectedPiecesMultiple?: Id<'piece_types'>[];
  onSelectedPiecesMultipleChange?: (pieces: Id<'piece_types'>[]) => void;
  numberValue?: string;
  onNumberValueChange?: (value: string) => void;
  thenValue?: string;
  onThenChange?: (value: string) => void;
  selectedThenPiece?: Id<'piece_types'>[];
  onThenPieceChange?: (pieces: Id<'piece_types'>[]) => void;
  targetSquareFile?: string;
  onTargetSquareFileChange?: (value: string) => void;
  targetSquareRank?: string;
  onTargetSquareRankChange?: (value: string) => void;
  // Delete functionality
  onDelete?: () => void;
  showDeleteButton?: boolean;
  isKing?: boolean;
  disabled?: boolean;
}

const whenOptions = [
  {
    value: 'OnCaptured',
    label: 'I am captured by',
    displayLabel: 'I am captured by',
  },
  {
    value: 'OnCapture',
    label: 'I capture',
    displayLabel: 'I capture',
  },
  {
    value: 'OnMove',
    label: 'I move',
    displayLabel: 'I move',
  },
  {
    value: 'OnTransformed',
    label: 'I am transformed',
    displayLabel: 'I am transformed',
  },
];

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

const thenOptions = [
  {
    value: 'GoToSquare',
    label: 'Go to',
    displayLabel: 'Go to',
  },
  {
    value: 'TransformPiece',
    label: 'Transform the capturer into',
    displayLabel: 'Transform the capturer into',
  },
  {
    value: 'KillTheCapturer',
    label: 'Kill the capturer',
    displayLabel: 'Kill the capturer',
  },
  {
    value: 'AddCarriedObject',
    label: 'Add carried object',
    displayLabel: 'Add carried object',
  },
  {
    value: 'RemoveCarriedObject',
    label: 'Remove carried object',
    displayLabel: 'Remove carried object',
  },
  {
    value: 'RemoveAllCarriedObjects',
    label: 'Remove all carried objects',
    displayLabel: 'Remove all carried objects',
  },
  {
    value: 'TransferCarriedObjectsToCapturer',
    label: 'Transfer carried objects to capturer',
    displayLabel: 'Transfer carried objects to capturer',
  },
  {
    value: 'SendMessage',
    label: 'Send message',
    displayLabel: 'Send message',
  },
];

export function EffectConfigurator({
  className = '',
  whenValue: externalWhenValue,
  onWhenChange,
  selectedWhenPieces: externalSelectedWhenPieces,
  onSelectedWhenPiecesChange,
  whenSelectionType,
  conditionValue: externalConditionValue,
  onConditionChange,
  selectedPiece: externalSelectedPiece,
  onSelectedPieceChange,
  selectedPiecesMultiple: externalSelectedPiecesMultiple,
  onSelectedPiecesMultipleChange,
  numberValue: externalNumberValue,
  onNumberValueChange,
  thenValue: externalThenValue,
  onThenChange,
  selectedThenPiece: externalSelectedThenPiece,
  onThenPieceChange,
  targetSquareFile: externalTargetSquareFile,
  onTargetSquareFileChange,
  targetSquareRank: externalTargetSquareRank,
  onTargetSquareRankChange,
  onDelete,
  showDeleteButton = false,
  isKing = false,
  disabled = false,
}: EffectConfiguratorProps) {
  // Internal state (used when no external props provided)
  const [internalWhenValue, setInternalWhenValue] =
    useState<string>('OnCaptured');
  const [internalSelectedWhenPieces, setInternalSelectedWhenPieces] = useState<
    Id<'piece_types'>[]
  >([]);
  const [internalConditionValue, setInternalConditionValue] =
    useState<string>('always');
  const [internalSelectedPiece, setInternalSelectedPiece] = useState<
    Id<'piece_types'>[]
  >([]);
  const [internalSelectedPiecesMultiple, setInternalSelectedPiecesMultiple] =
    useState<Id<'piece_types'>[]>([]);
  const [internalNumberValue, setInternalNumberValue] = useState<string>('1');
  const [internalThenValue, setInternalThenValue] =
    useState<string>('TransformPiece');
  const [internalSelectedThenPiece, setInternalSelectedThenPiece] = useState<
    Id<'piece_types'>[]
  >([]);
  const [internalTargetSquareFile, setInternalTargetSquareFile] =
    useState<string>('a');
  const [internalTargetSquareRank, setInternalTargetSquareRank] =
    useState<string>('1');

  // Use external props if provided, otherwise use internal state
  const whenValue = externalWhenValue ?? internalWhenValue;
  const setWhenValue = onWhenChange ?? setInternalWhenValue;
  const selectedWhenPieces =
    externalSelectedWhenPieces ?? internalSelectedWhenPieces;
  const setSelectedWhenPieces =
    onSelectedWhenPiecesChange ?? setInternalSelectedWhenPieces;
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
  const thenValue = externalThenValue ?? internalThenValue;
  const setThenValue = onThenChange ?? setInternalThenValue;
  const selectedThenPiece =
    externalSelectedThenPiece ?? internalSelectedThenPiece;
  const setSelectedThenPiece =
    onThenPieceChange ?? setInternalSelectedThenPiece;
  const targetSquareFile = externalTargetSquareFile ?? internalTargetSquareFile;
  const setTargetSquareFile =
    onTargetSquareFileChange ?? setInternalTargetSquareFile;
  const targetSquareRank = externalTargetSquareRank ?? internalTargetSquareRank;
  const setTargetSquareRank =
    onTargetSquareRankChange ?? setInternalTargetSquareRank;

  // Force reset selection when action type changes
  const prevThenValueRef = useRef(thenValue);
  useEffect(() => {
    if (prevThenValueRef.current !== thenValue) {
      setSelectedThenPiece([]);
      prevThenValueRef.current = thenValue;
    }
  }, [thenValue, setSelectedThenPiece]);

  useEffect(() => {
    if (thenValue === 'GoToSquare') {
      if (!targetSquareFile) {
        setTargetSquareFile('a');
      }
      if (!targetSquareRank) {
        setTargetSquareRank('1');
      }
    }
  }, [
    thenValue,
    targetSquareFile,
    targetSquareRank,
    setTargetSquareFile,
    setTargetSquareRank,
  ]);

  // Function to render appropriate children based on when selection
  const renderWhenChildren = () => {
    switch (whenValue) {
      case 'OnCaptured':
      case 'OnCapture':
        return (
          <PieceSelectorButton
            selectedPieces={selectedWhenPieces}
            onSelectionChange={setSelectedWhenPieces}
            allowMultiple={true}
            disabled={disabled}
            placeholder="Select pieces"
            title="Select Pieces"
            description="Choose which pieces trigger this effect."
            selectionType={whenSelectionType}
          />
        );
      case 'OnMove':
      case 'OnTransformed':
        return null; // No additional selection needed for move or transform
      default:
        return null;
    }
  };

  // Function to render appropriate children based on condition selection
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
            disabled={disabled}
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
              disabled={disabled}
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
            disabled={disabled}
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

  // Filter thenOptions based on isKing
  const filteredThenOptions = isKing
    ? thenOptions.filter(option => option.value !== 'TransformPiece')
    : thenOptions;

  // Auto-switch away from TransformPiece if piece becomes a king
  useEffect(() => {
    if (isKing && thenValue === 'TransformPiece') {
      // Switch to the first available option (usually AddCarriedObject)
      const newValue = filteredThenOptions[0]?.value || 'AddCarriedObject';
      setThenValue(newValue);
    }
  }, [isKing, thenValue, filteredThenOptions, setThenValue]);

  // Function to render appropriate children based on then selection
  const renderThenChildren = () => {
    switch (thenValue) {
      case 'TransformPiece':
        return (
          <PieceSelectorButton
            selectedPieces={selectedThenPiece}
            onSelectionChange={setSelectedThenPiece}
            allowMultiple={false}
            disabled={disabled}
            placeholder="Select piece"
            title="Select Piece"
            description="Choose which piece type to transform into."
            givenFilter={{ objects: false, kings: false }}
          />
        );
      case 'GoToSquare':
        const currentFileCode = (() => {
          const normalized = (
            targetSquareFile?.toString().trim().toLowerCase() || 'a'
          ).replace(/[^a-z]/g, '');
          if (!normalized) return 'a'.charCodeAt(0);
          return Math.max(
            'a'.charCodeAt(0),
            Math.min('l'.charCodeAt(0), normalized.charCodeAt(0))
          );
        })();

        const shiftFile = (delta: number) => {
          const nextCode = Math.max(
            'a'.charCodeAt(0),
            Math.min('l'.charCodeAt(0), currentFileCode + delta)
          );
          setTargetSquareFile(String.fromCharCode(nextCode));
        };

        return (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-full"
                onClick={() => shiftFile(-1)}
                disabled={disabled || currentFileCode <= 'a'.charCodeAt(0)}
              >
                -
              </Button>
              <Input
                type="text"
                variant="prop"
                value={targetSquareFile}
                disabled={disabled}
                onChange={e => {
                  const raw = e.target.value
                    .toLowerCase()
                    .replace(/[^a-z]/g, '');
                  if (!raw) {
                    setTargetSquareFile('');
                    return;
                  }
                  const code = Math.max(
                    'a'.charCodeAt(0),
                    Math.min('l'.charCodeAt(0), raw.charCodeAt(0))
                  );
                  setTargetSquareFile(String.fromCharCode(code));
                }}
                onBlur={() => {
                  if (!targetSquareFile) {
                    setTargetSquareFile('a');
                  }
                }}
                placeholder="a-l"
                className="w-14 text-center uppercase"
                maxLength={1}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-full"
                onClick={() => shiftFile(1)}
                disabled={disabled || currentFileCode >= 'l'.charCodeAt(0)}
              >
                +
              </Button>
            </div>
            <Input
              type="number"
              variant="prop"
              value={targetSquareRank}
              disabled={disabled}
              onChange={e => {
                const raw = e.target.value.replace(/[^0-9]/g, '');
                if (!raw) {
                  setTargetSquareRank('');
                  return;
                }
                const parsed = parseInt(raw, 10);
                const clamped = Math.max(1, Math.min(12, parsed));
                setTargetSquareRank(clamped.toString());
              }}
              onBlur={() => {
                if (!targetSquareRank) {
                  setTargetSquareRank('1');
                }
              }}
              placeholder="1-12"
              className="w-14 text-center"
              min={1}
              max={12}
            />
          </div>
        );
      case 'KillTheCapturer':
        return null; // No additional selection needed - kills the capturing piece
      case 'AddCarriedObject':
      case 'RemoveCarriedObject':
        return (
          <PieceSelectorButton
            selectedPieces={selectedThenPiece}
            onSelectionChange={setSelectedThenPiece}
            allowMultiple={false}
            disabled={disabled}
            placeholder="Select piece"
            title="Select Piece"
            description="Choose which object to add/remove."
            givenFilter={{ objects: true }}
          />
        );
      case 'RemoveAllCarriedObjects':
        return null; // No additional selection needed - removes all carried objects from source piece
      case 'TransferCarriedObjectsToCapturer':
        return null; // No additional selection needed - automatically transfers from captured piece to capturer
      case 'SendMessage':
        return (
          <Input
            type="text"
            variant="prop"
            placeholder="Enter message"
            className="w-48"
          />
        );
      default:
        return null;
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
          className="absolute top-4 right-4 h-8 w-8 text-red-500"
        >
          <Icon name="x" className="h-4 w-4" alt="Delete" />
        </Button>
      )}
      <div className="flex items-center justify-start gap-4">
        <p className="text-lg font-semibold whitespace-nowrap">When</p>
        <SelectWithVariable
          value={whenValue}
          onValueChange={setWhenValue}
          placeholder={whenOptions[0]?.label || 'Select when'}
          options={whenOptions}
          variant="bright"
          disabled={disabled}
        >
          {renderWhenChildren()}
        </SelectWithVariable>
      </div>
      <div className="flex items-center justify-start gap-4">
        <p className="text-lg font-semibold whitespace-nowrap">If</p>
        <SelectWithVariable
          value={conditionValue}
          onValueChange={setConditionValue}
          placeholder={conditionOptions[0]?.label || 'Select condition'}
          options={conditionOptions}
          variant="bright"
          disabled={disabled}
        >
          {renderConditionChildren()}
        </SelectWithVariable>
      </div>
      <div className="flex items-center justify-start gap-4">
        <p className="text-lg font-semibold whitespace-nowrap">Then</p>
        <SelectWithVariable
          value={thenValue}
          onValueChange={setThenValue}
          placeholder={filteredThenOptions[0]?.label || 'Select action'}
          options={filteredThenOptions}
          variant="bright"
          disabled={disabled}
        >
          {renderThenChildren()}
        </SelectWithVariable>
      </div>
    </div>
  );
}
