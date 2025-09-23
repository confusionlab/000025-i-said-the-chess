# Capture Restrictions System Design

## Overview

A configurable system for blocking or allowing piece captures based on conditions, integrated with the existing piece editor and effects system.

## Core Concepts

### Restriction Types

- **`block`**: Prevents a piece from capturing another piece type under certain conditions
- **`onlyAllow`**: Only allows a piece to capture another piece type under certain conditions

### Capturing Types

- **`capturing`**: The restriction applies to the piece doing the capturing
- **`beingCaptured`**: The restriction applies to the piece being captured

### Condition System

Reusable condition objects that can be used in both capture restrictions and effects triggers.

### Restriction Logic

**Both restriction types are enforced when the condition is TRUE:**

- **`"block"`**: Block the action when condition is TRUE
- **`"onlyAllow"`**: Only allow the action when condition is TRUE

The condition directly represents the state that triggers the restriction action.

## Data Structure

### Piece Metadata

```json
{
  "metadata": {
    "captureRestrictions": {
      "conditionalRules": [
        {
          "restrictionType": "onlyAllow",
          "restrictionPieceType": "queen",
          "capturingType": "capturing",
          "condition": {
            "hasCarriedObject": {
              "pieceTypeID": "sword"
            }
          }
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

#### Position-Based Conditions

```typescript
// On specific board position
onPosition: {
  square: 'e4';
}

// On back rank
onBackRank: {
  color: 'white';
}

// Adjacent to specific piece type
adjacentToPiece: {
  pieceTypeID: 'king';
}
```

#### Complex Conditions

```typescript
// Multiple conditions (AND logic)
allOf: [
  {
    hasCarriedObject: { pieceTypeID: 'sword' },
  },
  {
    onPosition: { square: 'e4' },
  },
];

// Either condition (OR logic)
anyOf: [
  {
    hasCarriedObject: { pieceTypeID: 'sword' },
  },
  {
    hasCarriedObject: { pieceTypeID: 'axe' },
  },
];
```

## Examples

### Example 1: Knight with Sword Requirement

```json
{
  "name": "Knight",
  "metadata": {
    "captureRestrictions": {
      "conditionalRules": [
        {
          "restrictionType": "onlyAllow",
          "restrictionPieceType": "queen",
          "capturingType": "capturing",
          "condition": {
            "hasCarriedObject": {
              "pieceTypeID": "sword"
            }
          }
        }
      ]
    }
  }
}
```

**Result**: Knight can only capture Queen when Knight is carrying a sword.

### Example 2: Defensive Piece

```json
{
  "name": "ShieldedWarrior",
  "metadata": {
    "captureRestrictions": {
      "conditionalRules": [
        {
          "restrictionType": "block",
          "restrictionPieceType": "knight",
          "capturingType": "capturing",
          "condition": {
            "hasCarriedObject": {
              "pieceTypeID": "sword"
            }
          }
        }
      ]
    }
  }
}
```

**Result**: ShieldedWarrior cannot be captured by Knights that have a sword.

### Example 3: Protected Piece

```json
{
  "name": "RoyalGuard",
  "metadata": {
    "captureRestrictions": {
      "conditionalRules": [
        {
          "restrictionType": "onlyAllow",
          "restrictionPieceType": "any",
          "capturingType": "beingCaptured",
          "condition": {
            "hasCarriedObject": {
              "pieceTypeID": "crown"
            }
          }
        }
      ]
    }
  }
}
```

**Result**: RoyalGuard can only be captured by any piece when RoyalGuard is carrying a crown.

### Example 4: Complex Condition

```json
{
  "name": "Guardian",
  "metadata": {
    "captureRestrictions": {
      "conditionalRules": [
        {
          "restrictionType": "onlyAllow",
          "restrictionPieceType": "any",
          "capturingType": "capturing",
          "condition": {
            "allOf": [
              {
                "hasCarriedObject": {
                  "pieceTypeID": "key"
                }
              },
              {
                "onPosition": {
                  "square": "e4"
                }
              }
            ]
          }
        }
      ]
    }
  }
}
```

**Result**: Guardian can only be captured by any piece when the attacker has a key AND is on square e4.

### Example 5: Mixed Restrictions

```json
{
  "name": "EliteWarrior",
  "metadata": {
    "captureRestrictions": {
      "conditionalRules": [
        {
          "restrictionType": "onlyAllow",
          "restrictionPieceType": "pawn",
          "capturingType": "capturing",
          "condition": {
            "hasCarriedObject": {
              "pieceTypeID": "armor"
            }
          }
        },
        {
          "restrictionType": "onlyAllow",
          "restrictionPieceType": "knight",
          "capturingType": "beingCaptured",
          "condition": {
            "hasCarriedObject": {
              "pieceTypeID": "shield"
            }
          }
        }
      ]
    }
  }
}
```

**Result**:

- EliteWarrior can only capture Pawns when EliteWarrior has armor
- EliteWarrior can only be captured by Knights when EliteWarrior has a shield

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
