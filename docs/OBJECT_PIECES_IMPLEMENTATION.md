# Object Pieces Implementation Guide

## Overview

This document outlines the implementation of **Object Pieces** - static pieces that can be captured and carried by other pieces, with their behavior driven entirely through the effects system.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Object Pieces Concept](#object-pieces-concept)
3. [Carrying System](#carrying-system)
4. [Effects Integration](#effects-integration)
5. [Schema Changes](#schema-changes)
6. [Implementation Plan](#implementation-plan)
7. [User Experience](#user-experience)
8. [Examples](#examples)
9. [Technical Details](#technical-details)

## Architecture Overview

The object pieces system follows a clean separation of concerns:

- **Metadata**: Runtime data bucket storing what objects are currently carried
- **Effects System**: All logic for pickup, drop, use, and restrictions
- **Piece Builder**: User interface for configuring object piece behavior
- **Game State**: Tracks carried objects per piece instance

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Piece Builder │───▶│  Effects System  │───▶│   Game State    │
│                 │    │                  │    │                 │
│ - Create Object │    │ - Pickup Logic   │    │ - Metadata      │
│ - Set Effects   │    │ - Drop Logic     │    │ - Carried Items │
│ - Configure     │    │ - Use Logic      │    │ - Runtime Data  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Object Pieces Concept

### What are Object Pieces?

Object pieces are **static, immobile pieces** that:

- Cannot move on their own
- Can be captured by other pieces
- Trigger effects when captured, used, or interacted with
- Can be carried by pieces that capture them

### Examples of Object Pieces (DO NOT HARD CODE)

1. **Treasures**: Valuable items that provide benefits when carried
2. **Tools**: Items that enable special actions or remove restrictions
3. **Keys**: Items required to access certain areas or capture certain pieces
4. **Consumables**: Items that trigger one-time effects when used
5. **Barriers**: Objects that block movement until certain conditions are met

## Carrying System

### Core Concept

The carrying system allows pieces to "pick up" object pieces and carry them around the board. The carried objects:

- Are removed from the board when picked up
- Are stored in the carrying piece's metadata
- Can be dropped, used, or transferred to other pieces
- Maintain their original properties and effects

### Data Structure

```typescript
interface GameState {
  position: Position;
  metadata?: {
    carriedObjects?: {
      [pieceInstanceId: string]: CarriedObject[];
    };
    carryingRules?: {
      [pieceTypeId: string]: {
        maxCapacity: number;
        allowedTypes: string[];
        restrictions: string[];
      };
    };
  };
}

interface CarriedObject {
  objectType: string; // Piece type ID of the carried object
  objectId: string; // Unique instance ID of the carried object
  acquiredAt: number; // Move number when acquired
  sourceSquare: string; // Square where it was picked up
  effects?: string[]; // Effects that trigger when used
  metadata?: any; // Additional object-specific data
}
```

## Effects Integration

### Game Engine Commands

The game engine provides predefined commands for carrying operations:

```typescript
const carryingCommands = [
  'AddCarriedObject', // Add object to piece's inventory
  'RemoveCarriedObject', // Remove object from piece's inventory
  'CheckCarriedObject', // Check if piece has specific object
  'ListCarriedObjects', // Get list of carried objects
  'SpawnCarriedObject', // Spawn carried object at location
  'TransferCarriedObject', // Move object between pieces
  'UseCarriedObject', // Trigger object's effects
  'DropAllCarriedObjects', // Drop all objects at current location
  'CheckCarryingCapacity', // Verify piece can carry more objects
  'FilterCarriedObjects', // Find objects by type/criteria
];
```

### Command Parameters

Each command accepts specific parameters:

```typescript
// AddCarriedObject
{
  command: 'AddCarriedObject',
  params: {
    piece: 'capturing_piece' | 'target_piece' | string,  // Piece to add object to
    object: 'captured_piece' | 'target_object' | string, // Object to add
    sourceSquare?: string,                                // Where object came from
    metadata?: any                                        // Additional object data
  }
}

// CheckCarriedObject
{
  command: 'CheckCarriedObject',
  params: {
    piece: string,                    // Piece to check
    requiredObject: string,           // Object type to look for
    action: 'allow_if_found' | 'block_if_missing' | 'warn_if_missing',
    message?: string                  // Custom message for block/warn actions
  }
}

// SpawnCarriedObject
{
  command: 'SpawnCarriedObject',
  params: {
    piece: string,                    // Piece carrying the object
    objectType: string,               // Type of object to spawn
    location: 'current_square' | 'target_square' | string,
    metadata?: any                    // Additional spawn data
  }
}
```

### Game Engine Events

The game engine provides predefined events that pieces can respond to:

```typescript
const gameEvents = [
  'OnCapture', // When object is captured
  'OnCarry', // When object is picked up
  'OnDrop', // When object is dropped
  'OnUse', // When object is used
  'OnTransfer', // When object is transferred
  'OnMove', // When piece moves
  'OnTurnStart', // When turn starts
  'OnTurnEnd', // When turn ends
  'OnGameStart', // When game starts
  'OnGameEnd', // When game ends
];
```

## Game Engine Architecture

### Pure Piece-Based Effects System

Effects are stored directly on pieces as configuration objects. The game engine provides execution capabilities for predefined commands, triggers, and parameters.

### Architecture

- **Pieces** contain `effects` configuration objects
- **Game Engine** provides execution capabilities for predefined commands
- **No effects table** - all effects are piece-specific
- **Configuration-driven** - pieces define what should happen, engine executes it

### Game Engine Components

```typescript
class GameEngine {
  // Command registry - predefined commands the engine can execute
  private commands: Map<string, CommandHandler> = new Map();

  // Event system - triggers events when game state changes
  private eventSystem: EventSystem;

  // Effect executor - runs piece effects when events occur
  private effectExecutor: EffectExecutor;

  // Register a command handler
  registerCommand(name: string, handler: CommandHandler): void;

  // Execute a command with parameters
  executeCommand(
    command: string,
    params: any,
    context: GameContext
  ): Promise<any>;

  // Trigger an event
  triggerEvent(event: string, context: GameContext): Promise<void>;
}
```

### Effect Execution Flow

```typescript
// When an event occurs (e.g., OnCapture):
// 1. Get the piece that triggered the event
const piece = getPieceFromContext(context);

// 2. Get piece's effects for this event
const pieceEffects =
  piece.effects?.filter(effect => effect.trigger.event === 'OnCapture') || [];

// 3. Execute each effect using game engine capabilities
for (const effect of pieceEffects) {
  await gameEngine.executeEffect(effect, context);
}
```

## Schema Changes

### Minimal Schema Updates

Two changes are needed to the existing schema:

```typescript
// In convex/schema.ts - piece_types table
piece_types: defineTable({
  name: v.string(),
  movement: v.object({...}),
  art_asset_id: v.optional(v.id('assets')),
  effects: v.optional(v.array(v.object({ // ← Piece-based effects configuration
    id: v.string(),
    name: v.string(),
    trigger: v.object({
      event: v.string(), // ← Predefined events (OnCapture, OnMove, etc.)
      when: v.optional(v.any()), // ← Conditions for when to trigger
    }),
    commands: v.array(v.object({
      command: v.string(), // ← Predefined commands (AddCarriedObject, etc.)
      params: v.optional(v.any()), // ← Command parameters
    })),
    priority: v.number(),
  }))),
  is_king: v.boolean(),
  is_object_piece: v.boolean(), // ← Add this field (required)
  can_promote: v.optional(v.boolean()),
  promotion_options: v.optional(v.array(v.id('piece_types'))),
  tags: v.optional(v.array(v.string())),
  metadata: v.optional(v.any()),
})

// In convex/schema.ts - boards table
layout: v.array(
  v.object({
    square: v.string(),
    piece_type_id: v.id('piece_types'),
    color: v.union(
      v.literal('white'),
      v.literal('black'),
      v.literal('neutral')  // ← Add this for object piece rendering
    ),
    initial_status: v.optional(v.string()),
  })
),
```

### Game State Metadata

The existing `metadata` field in game states will be used to store carried objects:

```typescript
// No schema changes needed - uses existing metadata field
game_states: defineTable({
  // ... existing fields
  metadata: v.optional(v.any()), // ← Already exists, will store carriedObjects
});
```

### Removed: Effects Table

The `effects` table is no longer needed. All effects are now stored directly on pieces as configuration objects.

## Implementation Status

### ✅ **Completed**

- **Schema Updates**: All required schema changes are implemented
  - `is_object_piece` field added to piece types
  - `effects` field added to piece types with proper structure
  - `'neutral'` color option added to board layout
  - `metadata` field exists in game states for carried objects
- **Basic Effects Engine**: Core infrastructure is implemented
  - Effect registration and execution system
  - Event system with basic events
  - Effect operations and selectors
  - Condition evaluation system
  - SeededRNG for deterministic randomness

### ❌ **Still Needed**

- **Carrying System Commands**: The specific carrying operations are not yet implemented
- **Metadata Management**: Helper functions for carried objects
- **Missing Events**: OnCarry, OnDrop, OnUse, OnTransfer events
- **UI Integration**: Object piece support in UI components

## Implementation Plan

### Phase 1: Core Infrastructure (Week 1-2)

#### 1.1 Schema Updates

- [x] Add `'neutral'` color option to board layout schema
- [x] Add `is_object_piece` field to piece types schema
- [x] Add `effects` field to piece types schema
- [x] Remove `effects` table from schema
- [ ] Update validation logic to handle neutral pieces

#### 1.2 Metadata Management

- [ ] Create helper functions for managing carried objects
- [ ] Implement CRUD operations for carried objects
- [ ] Add validation for carrying capacity and restrictions

**Note: Basic effects engine infrastructure is implemented** ✅

- Effects registration and execution system
- Event system with basic events (OnMove, OnCapture, etc.)
- Effect operations (SpawnPiece, DestroyPiece, ExplodeRadius, etc.)
- Selector system for targeting squares/pieces
- Condition evaluation system
- SeededRNG for deterministic randomness

#### 1.3 Game Engine Commands

- [ ] Implement `AddCarriedObject` command
- [ ] Implement `RemoveCarriedObject` command
- [ ] Implement `CheckCarriedObject` command
- [ ] Implement `SpawnCarriedObject` command

### Phase 2: Game Engine Integration (Week 3-4)

#### 2.1 Advanced Commands

- [ ] Implement `UseCarriedObject` command
- [ ] Implement `TransferCarriedObject` command
- [ ] Implement `DropAllCarriedObjects` command
- [ ] Implement `CheckCarryingCapacity` command

#### 2.3 Command Templates

- [ ] Create templates for common carrying scenarios
- [ ] Create templates for object piece behaviors
- [ ] Create templates for carrying restrictions

### Phase 3: UI Integration (Week 5-6)

#### 3.1 Piece Builder Updates

- [ ] Add "Is Object Piece" checkbox to piece builder
- [ ] Add object piece configuration options
- [ ] Add effects configuration UI to piece builder
- [ ] Add command and trigger builders

#### 3.2 Game UI Updates

- [ ] Add visual indicators for carried objects
- [ ] Add tooltips showing carried objects
- [ ] Add carried objects display in piece details
- [ ] Add interaction controls for drop/use actions

#### 3.3 Board Editor Updates

- [ ] Add neutral color option for piece placement
- [ ] Add object piece category in piece library
- [ ] Add object piece templates and examples

### Phase 4: Advanced Features (Week 7-8)

#### 4.1 Carrying Restrictions

- [ ] Implement carrying capacity limits
- [ ] Implement object type restrictions
- [ ] Implement piece-specific carrying rules

#### 4.2 Advanced Object Behaviors

- [ ] Implement consumable objects
- [ ] Implement key objects with access restrictions
- [ ] Implement barrier objects that block movement

#### 4.3 Performance Optimization

- [ ] Optimize metadata queries
- [ ] Add caching for carried object lookups
- [ ] Optimize effect execution for carrying operations

## User Experience

### Creating Object Pieces

1. **Open Piece Builder**
   - User clicks "Create New Piece"
   - Piece builder opens with default settings

2. **Configure Basic Properties**
   - Set name: "Treasure Chest"
   - Check "Is Object Piece" ✅
   - Leave movement pattern empty (immobile)

3. **Set Up Effects**
   - Add effect trigger: "OnCapture"
   - Configure effect steps:
     - `AddCarriedObject` (treasure → capturing piece)
     - `RemoveFromBoard` (remove treasure from board)
     - `SendMessage` ("Picked up treasure!")

4. **Add Tags and Metadata**
   - Add tags: "object", "treasure", "valuable"
   - Set carrying restrictions if needed

5. **Save Piece**
   - Piece is saved and available for board placement

### Placing Object Pieces on Boards

1. **Open Board Editor**
   - Select board to edit
   - Click "Add Piece" button

2. **Select Object Piece**
   - Choose from object pieces in library
   - Select "neutral" color (not white/black)

3. **Place on Board**
   - Click square to place object piece
   - Object piece appears with neutral styling

### Playing with Carrying

1. **Move Piece to Object**
   - Move piece to square containing object
   - Capture occurs automatically

2. **Object is Picked Up**
   - Object disappears from board
   - Piece now "carries" the object
   - Visual indicator shows carried object

3. **Use or Drop Object**
   - Right-click piece to see carried objects
   - Choose to drop or use object
   - Effects trigger based on configuration

## Examples

### Example 1: Basic Treasure

```typescript
// Treasure Chest Object Piece
const treasureChest = {
  name: 'Treasure Chest',
  is_object_piece: true, // ← Determines behavior (immobile, can be carried)
  movement: {
    baseMovement: {
      pattern: Array(5).fill(Array(5).fill(0)), // Immobile
      infiniteRays: Array(8).fill(false),
      canJump: false,
    },
  },
  effects: [
    // ← Piece-based effects configuration
    {
      id: 'treasure_pickup',
      name: 'Pick Up Treasure',
      trigger: {
        event: 'OnCapture', // ← Predefined event
        when: { capturedPieceIsObject: true }, // ← Condition
      },
      commands: [
        // ← Predefined commands
        {
          command: 'AddCarriedObject',
          params: {
            piece: 'capturing_piece',
            object: 'captured_piece',
            sourceSquare: 'capture_location',
          },
        },
        {
          command: 'RemoveFromBoard',
          params: { piece: 'captured_piece' },
        },
        {
          command: 'SendMessage',
          params: { message: 'Picked up treasure chest!' },
        },
      ],
      priority: 100,
    },
  ],
  tags: ['object', 'treasure'],
};

// When placed on board, use neutral color for rendering
const boardLayout = {
  square: 'e4',
  piece_type_id: treasureChestId,
  color: 'neutral', // ← Determines visual appearance
  initial_status: 'treasure',
};
```

### Example 2: Key Object

```typescript
// Magic Key Object Piece
const magicKey = {
  name: 'Magic Key',
  is_object_piece: true,
  movement: {
    baseMovement: {
      pattern: Array(5).fill(Array(5).fill(0)), // Immobile
      infiniteRays: Array(8).fill(false),
      canJump: false,
    },
  },
  effect_triggers: ['OnCapture', 'OnUse'],
  tags: ['object', 'key', 'magic'],
};

// Effect: Pick up key
const keyPickupEffect = {
  plan: {
    trigger: { event: 'OnCapture' },
    steps: [
      {
        op: 'AddCarriedObject',
        params: {
          piece: 'capturing_piece',
          object: 'captured_piece',
        },
      },
      {
        op: 'RemoveFromBoard',
        params: { piece: 'captured_piece' },
      },
      {
        op: 'ApplyStatus',
        params: {
          piece: 'capturing_piece',
          status: 'has_magic_key',
          duration: -1, // Permanent
        },
      },
    ],
  },
};

// Effect: Use key to unlock doors
const keyUseEffect = {
  plan: {
    trigger: { event: 'OnUse' },
    when: { carriedObjectType: 'magic_key' },
    steps: [
      {
        op: 'RemoveStatus',
        params: {
          piece: 'using_piece',
          status: 'locked_door',
        },
      },
      {
        op: 'SendMessage',
        params: { message: 'Door unlocked with magic key!' },
      },
    ],
  },
};
```

### Example 3: Carrying Restrictions

```typescript
// Guard Piece with Carrying Restrictions
const guard = {
  name: 'Guard',
  movement: {
    baseMovement: {
      pattern: [
        [0, 0, 1, 0, 0],
        [0, 1, 1, 1, 0],
        [1, 1, 0, 1, 1],
        [0, 1, 1, 1, 0],
        [0, 0, 1, 0, 0],
      ],
      infiniteRays: Array(8).fill(false),
      canJump: false,
    },
  },
  effect_triggers: ['OnMoveValidation', 'OnCapture'],
  carryingRules: {
    maxCapacity: 1,
    allowedTypes: ['badge', 'weapon'],
    restrictions: ['no_treasure'],
  },
};

// Effect: Restrict capture without badge
const captureRestrictionEffect = {
  plan: {
    trigger: { event: 'OnCapture' },
    when: { pieceType: 'guard' },
    steps: [
      {
        op: 'CheckCarriedObject',
        params: {
          piece: 'capturing_piece',
          requiredObject: 'guard_badge',
          action: 'block_if_missing',
        },
      },
      {
        op: 'ConditionalAction',
        params: {
          condition: 'has_required_object',
          trueAction: 'ExecuteCapture',
          falseAction: 'BlockMove',
          message: 'Need guard badge to capture this piece',
        },
      },
    ],
  },
};
```

### Example 4: Complex Multi-Step Interaction

```typescript
// Explosive Barrel Object
const explosiveBarrel = {
  name: 'Explosive Barrel',
  is_object_piece: true,
  movement: {
    baseMovement: {
      pattern: Array(5).fill(Array(5).fill(0)), // Immobile
      infiniteRays: Array(8).fill(false),
      canJump: false,
    },
  },
  effect_triggers: ['OnCapture', 'OnUse', 'OnDrop'],
  tags: ['object', 'explosive', 'dangerous'],
};

// Effect: Pick up explosive (with safety check)
const explosivePickupEffect = {
  plan: {
    trigger: { event: 'OnCapture' },
    steps: [
      {
        op: 'CheckCarriedObject',
        params: {
          piece: 'capturing_piece',
          requiredObject: 'safety_gear',
          action: 'warn_if_missing',
        },
      },
      {
        op: 'ConditionalAction',
        params: {
          condition: 'has_safety_gear',
          trueAction: 'SafePickup',
          falseAction: 'DangerousPickup',
        },
      },
    ],
  },
};

// Safe pickup sub-effect
const safePickupEffect = {
  plan: {
    trigger: { event: 'SafePickup' },
    steps: [
      {
        op: 'AddCarriedObject',
        params: {
          piece: 'capturing_piece',
          object: 'explosive_barrel',
        },
      },
      {
        op: 'RemoveFromBoard',
        params: { piece: 'explosive_barrel' },
      },
      {
        op: 'SendMessage',
        params: { message: 'Safely picked up explosive barrel' },
      },
    ],
  },
};

// Dangerous pickup sub-effect
const dangerousPickupEffect = {
  plan: {
    trigger: { event: 'DangerousPickup' },
    steps: [
      {
        op: 'AddCarriedObject',
        params: {
          piece: 'capturing_piece',
          object: 'explosive_barrel',
        },
      },
      {
        op: 'RemoveFromBoard',
        params: { piece: 'explosive_barrel' },
      },
      {
        op: 'ApplyStatus',
        params: {
          piece: 'capturing_piece',
          status: 'dangerous_cargo',
          duration: -1,
        },
      },
      {
        op: 'SendMessage',
        params: { message: 'Picked up explosive barrel - be careful!' },
      },
    ],
  },
};

// Effect: Use explosive (explode)
const explosiveUseEffect = {
  plan: {
    trigger: { event: 'OnUse' },
    when: { carriedObjectType: 'explosive_barrel' },
    steps: [
      {
        op: 'ExplodeRadius',
        params: {
          center: 'current_square',
          radius: 2,
          damage: 3,
        },
      },
      {
        op: 'RemoveCarriedObject',
        params: {
          piece: 'using_piece',
          object: 'explosive_barrel',
        },
      },
      {
        op: 'SendMessage',
        params: { message: 'BOOM! Explosive barrel detonated!' },
      },
    ],
  },
};
```

## Technical Details

### Metadata Structure

The carried objects are stored in the game state metadata as follows:

```typescript
interface CarriedObjectsMetadata {
  [pieceInstanceId: string]: CarriedObject[];
}

interface CarriedObject {
  objectType: string; // Piece type ID (e.g., "treasure_chest")
  objectId: string; // Unique instance ID
  acquiredAt: number; // Move number when picked up
  sourceSquare: string; // Square where it was picked up
  effects?: string[]; // Effects that trigger when used
  metadata?: {
    // Object-specific data
    durability?: number; // How many times it can be used
    charges?: number; // Number of uses remaining
    value?: number; // Monetary or point value
    description?: string; // User-readable description
    [key: string]: any; // Additional custom properties
  };
}
```

### Effect Operation Parameters

Each carrying effect operation accepts specific parameters:

```typescript
// AddCarriedObject
{
  op: 'AddCarriedObject',
  params: {
    piece: 'capturing_piece' | 'target_piece' | string,  // Piece to add object to
    object: 'captured_piece' | 'target_object' | string, // Object to add
    sourceSquare?: string,                                // Where object came from
    metadata?: any                                        // Additional object data
  }
}

// CheckCarriedObject
{
  op: 'CheckCarriedObject',
  params: {
    piece: string,                    // Piece to check
    requiredObject: string,           // Object type to look for
    action: 'allow_if_found' | 'block_if_missing' | 'warn_if_missing',
    message?: string                  // Custom message for block/warn actions
  }
}

// SpawnCarriedObject
{
  op: 'SpawnCarriedObject',
  params: {
    piece: string,                    // Piece carrying the object
    objectType: string,               // Type of object to spawn
    location: 'current_square' | 'target_square' | string,
    metadata?: any                    // Additional spawn data
  }
}
```
