# Effects Engine Implementation Guide

## Currently Verified Triggers and Commands

### Triggers

- `OnCapture` - Triggered when a piece captures another piece
- `OnCaptured` - Triggered when a piece is captured

### Commands

- `TransformPiece` - Transforms a piece to a new type (preserves instance ID by default)
- `SendMessage` - Sends a message to console (use `toConsole: true`)

## Overview

This document outlines the implementation of the **Effects Engine** - a pure piece-based system where pieces contain effect configurations and the game engine provides execution capabilities.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Core Components](#core-components)
3. [Implementation Plan](#implementation-plan)
4. [API Reference](#api-reference)
5. [Examples](#examples)
6. [Testing Strategy](#testing-strategy)

## Architecture Overview

The Effects Engine follows a clean separation of concerns:

- **Pieces** contain `effects` configuration objects
- **Game Engine** provides execution capabilities for predefined commands
- **Event System** triggers effects when game events occur
- **Command Registry** maps command names to execution functions

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Piece Config  │───▶│  Effects Engine  │───▶│   Game State    │
│                 │    │                  │    │                 │
│ - effects[]     │    │ - Command Registry│    │ - Metadata      │
│ - triggers      │    │ - Event System   │    │ - Carried Items │
│ - commands      │    │ - Executor       │    │ - Runtime Data  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Core Components

### 1. Game Engine

Central hub that manages commands, events, and effect execution.

### 2. Command Registry

Maps command names to execution functions.

### 3. Event System

Triggers events when game state changes.

### 4. Effect Executor

Runs piece effects when events occur.

## Implementation Plan

### Phase 1: Core Engine (Week 1)

#### 1.1 Game Engine Class

- [x] Create `GameEngine` base class
- [x] Add command registry (`Map<string, CommandHandler>`)
- [x] Add event system integration
- [x] Add effect executor

#### 1.2 Basic Commands

- [x] Implement `SendMessage` command
- [x] Implement `ApplyStatus` command
- [x] Implement `RemoveStatus` command
- [x] Implement `LogEvent` command

#### 1.3 Event System

- [x] Create `EventSystem` class
- [x] Add event triggering (`triggerEvent`)
- [x] Add event listeners (`addEventListener`)
- [x] Add event context management

#### 1.4 Effect Executor

- [x] Create `EffectExecutor` class
- [x] Add effect filtering by trigger
- [x] Add command execution pipeline
- [x] Add error handling and logging

### Phase 2: Carrying Commands (Week 2)

#### 2.1 Metadata Management

- [ ] Create `CarriedObjectsManager` class
- [ ] Add CRUD operations for carried objects
- [ ] Add validation for carrying capacity
- [ ] Add object type restrictions

#### 2.2 Carrying Commands

- [ ] Implement `AddCarriedObject` command
- [ ] Implement `RemoveCarriedObject` command
- [ ] Implement `CheckCarriedObject` command
- [ ] Implement `ListCarriedObjects` command
- [ ] Implement `SpawnCarriedObject` command
- [ ] Implement `TransferCarriedObject` command
- [ ] Implement `UseCarriedObject` command
- [ ] Implement `DropAllCarriedObjects` command
- [ ] Implement `CheckCarryingCapacity` command
- [ ] Implement `FilterCarriedObjects` command

#### 2.3 Game State Integration

- [ ] Add carried objects to game state metadata
- [ ] Add carrying validation to move system
- [ ] Add carrying persistence to save/load

### Phase 3: Advanced Features (Week 3)

#### 3.1 Conditional Logic

- [ ] Add `IfCondition` command
- [ ] Add `SwitchCase` command
- [ ] Add `Loop` command
- [ ] Add condition evaluation system

#### 3.2 Board Manipulation

- [ ] Implement `SpawnPiece` command
- [ ] Implement `DestroyPiece` command
- [ ] Implement `MovePiece` command
- [ ] Implement `TransformPiece` command

#### 3.3 Visual Effects

- [ ] Implement `PlayAnimation` command
- [ ] Implement `ShowHighlight` command
- [ ] Implement `PlaySound` command
- [ ] Implement `ShowParticleEffect` command

### Phase 4: Testing & Optimization (Week 4)

#### 4.1 Unit Tests

- [ ] Test all command handlers
- [ ] Test event system
- [ ] Test effect executor
- [ ] Test error handling

#### 4.2 Integration Tests

- [ ] Test complete effect workflows
- [ ] Test carrying system end-to-end
- [ ] Test performance with many effects
- [ ] Test edge cases and error conditions

#### 4.3 Performance Optimization

- [ ] Add command execution caching
- [ ] Optimize event filtering
- [ ] Add effect execution batching
- [ ] Add memory management

## API Reference

### Game Engine

```typescript
class GameEngine {
  // Command management
  registerCommand(name: string, handler: CommandHandler): void;
  unregisterCommand(name: string): void;
  executeCommand(
    command: string,
    params: any,
    context: GameContext
  ): Promise<any>;

  // Event management
  triggerEvent(event: string, context: GameContext): Promise<void>;
  addEventListener(event: string, listener: EventListener): void;
  removeEventListener(event: string, listener: EventListener): void;

  // Effect execution
  executePieceEffects(
    piece: Piece,
    event: string,
    context: GameContext
  ): Promise<void>;
  executeAllEffects(event: string, context: GameContext): Promise<void>;
}
```

### Command Handler

```typescript
type CommandHandler = (params: any, context: GameContext) => Promise<any>;

interface GameContext {
  gameState: GameState;
  event: string;
  sourcePiece?: Piece;
  targetPiece?: Piece;
  sourceSquare?: string;
  targetSquare?: string;
  metadata?: any;
}
```

### Event Listener

```typescript
type EventListener = (context: GameContext) => Promise<void>;
```

## Examples

### Basic Effect

```typescript
// Piece with simple effect
const knight = {
  name: 'Knight',
  effects: [
    {
      id: 'knight_capture',
      name: 'Knight Capture Effect',
      trigger: {
        event: 'OnCapture',
        when: { pieceType: 'knight' },
      },
      commands: [
        {
          command: 'SendMessage',
          params: { message: 'Knight captured a piece!' },
        },
        {
          command: 'ApplyStatus',
          params: {
            piece: 'capturing_piece',
            status: 'has_captured',
            duration: 1,
          },
        },
      ],
      priority: 100,
    },
  ],
};

// Register command
engine.registerCommand('SendMessage', async (params, context) => {
  console.log(`[${context.event}] ${params.message}`);
});

// Register command
engine.registerCommand('ApplyStatus', async (params, context) => {
  const piece = context.gameState.pieces[params.piece];
  if (piece) {
    piece.statuses = piece.statuses || [];
    piece.statuses.push({
      name: params.status,
      duration: params.duration,
      appliedAt: Date.now(),
    });
  }
});
```

### Carrying Effect

```typescript
// Object piece with carrying effect
const treasureChest = {
  name: 'Treasure Chest',
  is_object_piece: true,
  effects: [
    {
      id: 'treasure_pickup',
      name: 'Pick Up Treasure',
      trigger: {
        event: 'OnCapture',
        when: { capturedPieceIsObject: true },
      },
      commands: [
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
};
```

### Complex Conditional Effect

```typescript
// Piece with conditional logic
const guard = {
  name: 'Guard',
  effects: [
    {
      id: 'guard_capture_restriction',
      name: 'Guard Capture Restriction',
      trigger: {
        event: 'OnCapture',
        when: { pieceType: 'guard' },
      },
      commands: [
        {
          command: 'CheckCarriedObject',
          params: {
            piece: 'capturing_piece',
            requiredObject: 'guard_badge',
            action: 'block_if_missing',
          },
        },
        {
          command: 'IfCondition',
          params: {
            condition: 'has_required_object',
            trueCommands: [
              {
                command: 'SendMessage',
                params: {
                  message: 'Guard captured with proper authorization!',
                },
              },
            ],
            falseCommands: [
              {
                command: 'BlockMove',
                params: { message: 'Need guard badge to capture this piece!' },
              },
            ],
          },
        },
      ],
      priority: 200,
    },
  ],
};
```

## Testing Strategy

### Unit Tests

```typescript
describe('GameEngine', () => {
  let engine: GameEngine;
  let mockContext: GameContext;

  beforeEach(() => {
    engine = new GameEngine();
    mockContext = {
      gameState: mockGameState,
      event: 'OnCapture',
      sourcePiece: mockKnight,
      targetPiece: mockPawn,
    };
  });

  test('should register and execute commands', async () => {
    const mockHandler = jest.fn().mockResolvedValue('success');
    engine.registerCommand('TestCommand', mockHandler);

    const result = await engine.executeCommand(
      'TestCommand',
      { test: 'data' },
      mockContext
    );

    expect(mockHandler).toHaveBeenCalledWith({ test: 'data' }, mockContext);
    expect(result).toBe('success');
  });

  test('should trigger events and execute effects', async () => {
    const mockPiece = {
      effects: [
        {
          id: 'test_effect',
          trigger: { event: 'OnCapture' },
          commands: [{ command: 'TestCommand', params: {} }],
        },
      ],
    };

    engine.registerCommand('TestCommand', jest.fn());
    await engine.executePieceEffects(mockPiece, 'OnCapture', mockContext);

    // Verify effect was executed
  });
});
```

### Integration Tests

```typescript
describe('Carrying System Integration', () => {
  test('should pick up object when capturing', async () => {
    const treasureChest = createTreasureChest();
    const adventurer = createAdventurer();
    const gameState = createGameState([treasureChest, adventurer]);

    const engine = new GameEngine();
    setupCarryingCommands(engine);

    // Simulate capture
    await engine.triggerEvent('OnCapture', {
      gameState,
      sourcePiece: adventurer,
      targetPiece: treasureChest,
      sourceSquare: 'e2',
      targetSquare: 'e4',
    });

    // Verify treasure was picked up
    expect(gameState.metadata.carriedObjects[adventurer.id]).toContain(
      treasureChest
    );
    expect(gameState.board['e4']).toBeNull();
  });
});
```

### Performance Tests

```typescript
describe('Performance', () => {
  test('should handle many effects efficiently', async () => {
    const engine = new GameEngine();
    const pieces = createManyPiecesWithEffects(1000);

    const startTime = Date.now();
    await engine.executeAllEffects('OnTurnStart', mockContext);
    const endTime = Date.now();

    expect(endTime - startTime).toBeLessThan(100); // Should complete in <100ms
  });
});
```

## File Structure

```
src/lib/
├── effects/
│   ├── GameEngine.ts
│   ├── CommandRegistry.ts
│   ├── EventSystem.ts
│   ├── EffectExecutor.ts
│   └── commands/
│       ├── BasicCommands.ts
│       ├── CarryingCommands.ts
│       ├── BoardCommands.ts
│       └── VisualCommands.ts
├── game/
│   ├── GameState.ts
│   ├── Piece.ts
│   └── Board.ts
└── utils/
    ├── Validation.ts
    └── Helpers.ts
```

## Success Criteria

- [ ] All basic commands work correctly
- [ ] Event system triggers effects properly
- [ ] Carrying system functions end-to-end
- [ ] Performance is acceptable with 100+ effects
- [ ] Error handling prevents crashes
- [ ] Unit tests cover all functionality
- [ ] Integration tests validate workflows
- [ ] Documentation is complete and accurate

## Next Steps

1. **Start with Phase 1** - Core engine and basic commands
2. **Test with simple pieces** - Validate architecture works
3. **Add carrying commands** - Build on proven foundation
4. **Create object pieces** - Use effects engine for object behaviors
5. **Add UI integration** - Connect to piece builder

This effects engine will be the foundation that enables all advanced piece behaviors, including object pieces and carrying mechanics!
