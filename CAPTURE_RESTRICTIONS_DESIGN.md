# Capture Restrictions System Design

## Overview

A configurable system for blocking or allowing piece captures based on conditions, integrated with the existing piece editor and effects system.

## Core Concepts

### Blocking System

- **`condition`**: The condition that must be true for the block to be enforced
- **`blockCapturingType`**: Whether the condition checks the capturing piece or the piece being captured
- **`blockPieceType`**: The piece type that is blocked from being captured (use `"all"` for any piece)

### Capturing Types

- **`capturing`**: The condition checks the piece doing the capturing
- **`beingCapturedBy`**: The condition checks the piece being captured

### Condition System

Reusable condition objects that can be used in both capture restrictions and effects triggers.

### Restriction Logic

**The block is enforced when the condition is TRUE:**

- When condition is TRUE → Block the capture
- When condition is FALSE → Allow the capture

The condition directly represents the state that triggers the blocking action.
**Condition is in the perspective of the owner that the condition is being called from**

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
              "pieceTypeID": "sword"
            }
          },
          "blockCapturingType": "capturing",
          "blockPieceType": "queen"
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
  pieceTypeID: "sword"
}

// Has multiple of a specific object
hasNumberOfCarriedObjects: {
  pieceTypeID: "coin",
  number: 3
}

// Has any of several objects
hasAnyOfObjects: {
  pieceTypeIDs: ["sword", "axe", "mace"]
}

// Lacks a specific object
lacksCarriedObject: {
  pieceTypeID: "shield"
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
              "pieceTypeID": "sword"
            }
          },
          "blockCapturingType": "capturing",
          "blockPieceType": "queen"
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
                    "pieceTypeID": "Shield"
                }
            }
            "blockCapturingType": "beingCapturedBy",
            "blockPieceType": "knight",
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
              "pieceTypeID": "crown"
            }
          },
          "blockCapturingType": "beingCapturedBy",
          "blockPieceType": "all"
        }
      ]
    }
  }
}
```

## Integration Points

### 1. Piece Editor

- New "Capture Restrictions" section
- Visual condition builder
- Reusable condition components

### 2. Rules Engine

- Validation during move processing
- Shared condition evaluator
- Integration with existing move validation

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

## Implementation Notes

- Uses existing `metadata` field in piece schema
- No database migrations required
- Backward compatible with existing pieces
- Integrates with current carrying system
- Leverages existing piece editor patterns
