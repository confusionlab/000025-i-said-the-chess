# Capture Restrictions System Design

## Overview

A configurable system for blocking or allowing piece captures based on conditions, integrated with the existing piece editor and effects system.

## Core Concepts

### Blocking System

- **`condition`**: The condition that must be true for the block to be enforced
- **`subject`**: Which piece to evaluate the condition against (`"attacker"` or `"defender"`)
- **`opponentPieceType`**: The piece type of the opponent that triggers the block (use `"all"` for any piece type)

### Subject Types

- **`attacker`**: The condition checks the piece doing the capturing
- **`defender`**: The condition checks the piece being captured

### Condition System

Reusable condition objects that can be used in both capture restrictions and effects triggers.

### Restriction Logic

**The block is enforced when the condition is TRUE:**

- When condition is TRUE → Block the capture
- When condition is FALSE → Allow the capture

The condition directly represents the state that triggers the blocking action.

**Rule Evaluation:**

- If ANY rule evaluates to TRUE, the capture is blocked
- Multiple rules are evaluated independently

## Data Structure

### Piece Metadata

```json
{
  "metadata": {
    "captureBlock": {
      "blockRules": [
        {
          "condition": {
            "lacksCarriedObject": {
              "pieceTypeId": "sword"
            }
          },
          "subject": "attacker",
          "opponentPieceType": "queen"
        }
      ]
    }
  }
}
```

### Condition Objects

#### Basic Conditions

```typescript
// Has a specific carried object
hasCarriedObject: {
  pieceTypeId: "sword"
}

// Has multiple of a specific object
hasNumberOfCarriedObjects: {
  pieceTypeId: "coin",
  number: 3
}

// Has any of several objects
hasAnyOfObjects: {
  pieceTypeIds: ["sword", "axe", "mace"]
}

// Lacks a specific object
lacksCarriedObject: {
  pieceTypeId: "shield"
}
```

## Examples

### Example 1: Knight with Sword Requirement

```json
{
  "name": "Knight",
  "metadata": {
    "captureBlock": {
      "blockRules": [
        {
          "condition": {
            "lacksCarriedObject": {
              "pieceTypeId": "sword"
            }
          },
          "subject": "attacker",
          "opponentPieceType": "queen"
        }
      ]
    }
  }
}
```

**Result**: Knight cannot capture Queen when Knight lacks a sword.

### Example 2: Defensive Piece

```json
{
  "name": "ShieldedWarrior",
  "metadata": {
    "captureBlock": {
      "blockRules": [
        {
            "condition": {
                "hasCarriedObject": {
                    "pieceTypeId": "Shield"
                }
            }
            "subject": "defender",
            "opponentPieceType": "knight",
        }
      ]
    }
  }
}
```

**Result**: ShieldedWarrior cannot be captured by Knights when ShieldedWarrior has a shield.

### Example 3: Protected Piece

```json
{
  "name": "RoyalGuard",
  "metadata": {
    "captureBlock": {
      "blockRules": [
        {
          "condition": {
            "hasCarriedObject": {
              "pieceTypeId": "crown"
            }
          },
          "subject": "defender",
          "opponentPieceType": "all"
        }
      ]
    }
  }
}
```

## Technical Implementation

### Storage Format

Carried objects are stored in the game state as:

```typescript
gameState.metadata.pieceMetadata[pieceInstanceId].carriedObjects: string[]
```

Where `pieceInstanceId` is derived from the piece's `metadata.instanceId` or generated as `${pieceTypeId}-${square}`.

### Condition Evaluation

Conditions are evaluated against the `subject` piece's carried objects:

- `hasCarriedObject`: Check if array contains the `pieceTypeId`
- `lacksCarriedObject`: Check if array does NOT contain the `pieceTypeId`
- `hasNumberOfCarriedObjects`: Count occurrences of `pieceTypeId` in array
- `hasAnyOfObjects`: Check if array contains any of the `pieceTypeIds`

### Integration Points

### 1. Piece Editor

- New "Capture Restrictions" section
- Visual condition builder
- Reusable condition components

### 2. Rules Engine

- Validation during move processing (after own-piece check, before movement validation)
- Shared condition evaluator with effects system
- Integration with existing move validation
- Move generation must filter out blocked captures

### 3. Effects System

- Same condition objects for effect triggers
- Unified condition evaluation logic
- Consistent user experience

## Benefits

1. **Configurable**: Set up restrictions in the piece editor
2. **Extensible**: Easy to add new condition types
3. **Reusable**: Same conditions work in effects and restrictions
4. **Maintainable**: Centralized condition evaluation
5. **User-Friendly**: Visual configuration interface
6. **Performance**: Synchronous validation, no effects overhead

## Edge Cases & Special Considerations

### Neutral Pieces

- Neutral pieces cannot move so cannot be attacker. It can only be defender.

### Multiple Rules

- If ANY rule evaluates to TRUE, capture is blocked
- Rules are evaluated independently
- Order of evaluation doesn't matter

## Implementation Notes

- Uses existing `metadata` field in piece schema
- No database migrations required
- Backward compatible with existing pieces
- Integrates with current carrying system
- Leverages existing piece editor patterns
- Requires shared condition evaluator module
- Must integrate with both move validation and move generation
