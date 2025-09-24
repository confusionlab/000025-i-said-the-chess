/**
 * Effects Engine Scaffold: Trigger model, selector stubs, seeded RNG, execution pipeline
 * Handles custom effects that can be triggered by game events
 */

import { GameCoreState } from './gameCore';
import {
  Position,
  Move,
  squareToCoords,
  coordsToSquare,
  encodePieceWithInstanceId,
  decodePiece,
} from './serialization';

export interface EffectTrigger {
  event: EffectEvent;
  condition?: EffectCondition;
  priority: number;
}

export interface EffectPlan {
  trigger: EffectTrigger;
  steps: EffectStep[];
  priority: number;
}

export interface Effect {
  id: string;
  name: string;
  plan: EffectPlan;
  version: number;
  metadata?: Record<string, unknown>;
}

export interface EffectStep {
  op: EffectOperation;
  params?: Record<string, unknown>;
  selector?: EffectSelector;
  condition?: EffectCondition;
}

export interface EffectContext {
  gameState: GameCoreState;
  triggeringMove?: Move;
  triggeringSquare?: string;
  affectedSquares?: string[];
  rng: SeededRNG;
  executionId: string;
  timestamp: Date;
}

export interface EffectResult {
  success: boolean;
  newGameState?: GameCoreState;
  affectedSquares: string[];
  messages: string[];
  errors: string[];
  executionTime: number;
}

export interface EffectExecution {
  id: string;
  effectId: string;
  trigger: EffectTrigger;
  context: EffectContext;
  result?: EffectResult;
  startTime: Date;
  endTime?: Date;
  status: 'pending' | 'executing' | 'completed' | 'failed' | 'cancelled';
}

// Effect Events
export type EffectEvent =
  | 'OnMove'
  | 'OnCapture'
  | 'OnCaptured'
  | 'OnCheck'
  | 'OnCheckmate'
  | 'OnPromotion'
  | 'OnTurnStart'
  | 'OnTurnEnd'
  | 'OnGameStart'
  | 'OnGameEnd'
  | 'OnSquareEnter'
  | 'OnSquareLeave'
  | 'OnPieceSpawn'
  | 'OnPieceDestroy';

// Effect Operations
export type EffectOperation =
  | 'SpawnPiece'
  | 'DestroyPiece'
  | 'MovePiece'
  | 'TransformPiece'
  | 'ExplodeRadius'
  | 'ApplyStatus'
  | 'RemoveStatus'
  | 'DamageSquare'
  | 'HealSquare'
  | 'TeleportPiece'
  | 'SwapPieces'
  | 'ClonePiece'
  | 'CreateBarrier'
  | 'SendMessage'
  | 'PlaySound'
  | 'PlayAnimation';

// Effect Selectors
export interface EffectSelector {
  type: SelectorType;
  params: Record<string, unknown>;
}

export type SelectorType =
  | 'AllSquares'
  | 'EmptySquares'
  | 'OccupiedSquares'
  | 'SquaresInRadius'
  | 'SquaresInLine'
  | 'SquaresOfColor'
  | 'PiecesOfType'
  | 'PiecesOfColor'
  | 'AdjacentSquares'
  | 'DiagonalSquares'
  | 'RandomSquares'
  | 'SpecificSquares';

// Effect Conditions
export interface EffectCondition {
  type: ConditionType;
  params: Record<string, unknown>;
}

export type ConditionType =
  | 'PieceType'
  | 'PieceColor'
  | 'SquareEmpty'
  | 'SquareOccupied'
  | 'InCheck'
  | 'MoveCount'
  | 'TurnNumber'
  | 'RandomChance'
  | 'HasStatus'
  | 'DistanceFrom'
  | 'Custom';

/**
 * Seeded Random Number Generator
 */
export class SeededRNG {
  private seed: number;
  private state: number;

  constructor(seed: number = Date.now()) {
    this.seed = seed;
    this.state = seed;
  }

  /**
   * Generate next random number (0-1)
   */
  next(): number {
    // Linear Congruential Generator
    this.state = (this.state * 1664525 + 1013904223) % 4294967296;
    return this.state / 4294967296;
  }

  /**
   * Generate random integer between min and max (inclusive)
   */
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  /**
   * Generate random boolean with given probability
   */
  nextBoolean(probability: number = 0.5): boolean {
    return this.next() < probability;
  }

  /**
   * Pick random element from array
   */
  choice<T>(array: T[]): T {
    if (array.length === 0) {
      throw new Error('Cannot choose from empty array');
    }
    const index = this.nextInt(0, array.length - 1);
    return array[index]!; // Safe because we checked length > 0
  }

  /**
   * Shuffle array in place
   */
  shuffle<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i);
      const temp = shuffled[i]!;
      shuffled[i] = shuffled[j]!;
      shuffled[j] = temp;
    }
    return shuffled;
  }

  /**
   * Reset RNG to initial seed
   */
  reset(): void {
    this.state = this.seed;
  }

  /**
   * Get current seed
   */
  getSeed(): number {
    return this.seed;
  }
}

/**
 * Effects Engine - manages effect execution
 */
export class EffectsEngine {
  private effects: Map<string, Effect> = new Map();
  private executionQueue: EffectExecution[] = [];
  private isExecuting: boolean = false;
  private maxExecutionTime: number = 5000; // 5 seconds max
  private maxExecutionsPerTurn: number = 100;
  private executionCount: number = 0;

  /**
   * Register an effect
   */
  registerEffect(effect: Effect): void {
    this.effects.set(effect.id, effect);
  }

  /**
   * Unregister an effect
   */
  unregisterEffect(effectId: string): void {
    this.effects.delete(effectId);
  }

  /**
   * Get all registered effects
   */
  getEffects(): Effect[] {
    return Array.from(this.effects.values());
  }

  /**
   * Trigger effects for a specific event
   */
  async triggerEffects(
    event: EffectEvent,
    context: Partial<EffectContext>
  ): Promise<EffectResult[]> {
    if (this.isExecuting) {
      throw new Error('Effects engine is already executing');
    }

    this.isExecuting = true;
    this.executionCount = 0;

    try {
      const results: EffectResult[] = [];
      const triggeredEffects = this.findTriggeredEffects(event, context);

      // Sort by priority (higher priority first)
      triggeredEffects.sort((a, b) => b.plan.priority - a.plan.priority);

      for (const effect of triggeredEffects) {
        if (this.executionCount >= this.maxExecutionsPerTurn) {
          break;
        }

        const result = await this.executeEffect(effect, context);
        results.push(result);
        this.executionCount++;

        // Update context with new game state if successful
        if (result.success && result.newGameState) {
          context.gameState = result.newGameState;
        }
      }

      return results;
    } finally {
      this.isExecuting = false;
    }
  }

  /**
   * Find effects triggered by an event
   */
  private findTriggeredEffects(
    event: EffectEvent,
    context: Partial<EffectContext>
  ): Effect[] {
    const triggeredEffects: Effect[] = [];

    for (const effect of this.effects.values()) {
      if (effect.plan.trigger.event === event) {
        // Check trigger condition if present
        if (effect.plan.trigger.condition) {
          if (this.evaluateCondition(effect.plan.trigger.condition, context)) {
            triggeredEffects.push(effect);
          }
        } else {
          triggeredEffects.push(effect);
        }
      }
    }

    return triggeredEffects;
  }

  /**
   * Execute a single effect
   */
  private async executeEffect(
    effect: Effect,
    context: Partial<EffectContext>
  ): Promise<EffectResult> {
    const startTime = Date.now();
    const executionId = this.generateExecutionId();

    // Create full context
    if (!context.gameState) {
      throw new Error('Game state is required for effect execution');
    }

    const fullContext: EffectContext = {
      gameState: context.gameState,
      triggeringMove: context.triggeringMove,
      triggeringSquare: context.triggeringSquare,
      affectedSquares: context.affectedSquares || [],
      rng: new SeededRNG(startTime),
      executionId,
      timestamp: new Date(),
    };

    const execution: EffectExecution = {
      id: executionId,
      effectId: effect.id,
      trigger: effect.plan.trigger,
      context: fullContext,
      startTime: new Date(),
      status: 'executing',
    };

    this.executionQueue.push(execution);

    try {
      let currentGameState = fullContext.gameState;
      const affectedSquares: string[] = [];
      const messages: string[] = [];
      const errors: string[] = [];

      // Execute each step
      for (const step of effect.plan.steps) {
        // Check step condition if present
        if (
          step.condition &&
          !this.evaluateCondition(step.condition, fullContext)
        ) {
          continue;
        }

        // Execute step
        const stepResult = await this.executeEffectStep(step, fullContext);

        if (stepResult.success) {
          if (stepResult.newGameState) {
            currentGameState = stepResult.newGameState;
            fullContext.gameState = currentGameState;
          }
          affectedSquares.push(...stepResult.affectedSquares);
          messages.push(...stepResult.messages);
        } else {
          errors.push(...stepResult.errors);
        }

        // Check execution time limit
        if (Date.now() - startTime > this.maxExecutionTime) {
          errors.push('Effect execution timeout');
          break;
        }
      }

      const result: EffectResult = {
        success: errors.length === 0,
        newGameState: currentGameState,
        affectedSquares: [...new Set(affectedSquares)],
        messages,
        errors,
        executionTime: Date.now() - startTime,
      };

      execution.result = result;
      execution.endTime = new Date();
      execution.status = result.success ? 'completed' : 'failed';

      return result;
    } catch (error) {
      execution.endTime = new Date();
      execution.status = 'failed';

      return {
        success: false,
        affectedSquares: [],
        messages: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        executionTime: Date.now() - startTime,
      };
    }
  }

  /**
   * Execute a single effect step
   */
  private async executeEffectStep(
    step: EffectStep,
    context: EffectContext
  ): Promise<EffectResult> {
    const startTime = Date.now();

    try {
      switch (step.op) {
        case 'SpawnPiece':
          return this.executeSpawnPiece(step, context);

        case 'DestroyPiece':
          return this.executeDestroyPiece(step, context);

        case 'ExplodeRadius':
          return this.executeExplodeRadius(step, context);

        case 'ApplyStatus':
          return this.executeApplyStatus(step, context);

        case 'SendMessage':
          return this.executeSendMessage(step);

        default:
          return {
            success: false,
            affectedSquares: [],
            messages: [],
            errors: [`Unknown effect operation: ${step.op}`],
            executionTime: Date.now() - startTime,
          };
      }
    } catch (error) {
      return {
        success: false,
        affectedSquares: [],
        messages: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        executionTime: Date.now() - startTime,
      };
    }
  }

  /**
   * Execute spawn piece operation
   */
  private executeSpawnPiece(
    step: EffectStep,
    context: EffectContext
  ): EffectResult {
    const squares = step.selector
      ? this.selectSquares(step.selector, context)
      : [];
    const pieceTypeId =
      (step.params && (step.params['pieceTypeId'] as string)) || '';
    const color =
      (step.params && (step.params['color'] as 'white' | 'black')) || 'white';

    const affectedSquares: string[] = [];
    const messages: string[] = [];

    for (const square of (squares || []).slice(0, 1)) {
      // Only spawn on first selected square
      const coords = squareToCoords(square);
      if (
        context.gameState.position.board[coords.row]?.[coords.col] === null &&
        pieceTypeId
      ) {
        // Create new game state with spawned piece
        const newBoard = context.gameState.position.board.map(row => [...row]);
        newBoard[coords.row]![coords.col] = encodePieceWithInstanceId(
          color,
          pieceTypeId
        );

        const newPosition: Position = {
          ...context.gameState.position,
          board: newBoard,
        };

        const newGameState: GameCoreState = {
          ...context.gameState,
          position: newPosition,
        };

        affectedSquares.push(square);
        messages.push(`Spawned ${color} ${pieceTypeId} on ${square}`);

        return {
          success: true,
          newGameState,
          affectedSquares,
          messages,
          errors: [],
          executionTime: 0,
        };
      }
    }

    return {
      success: false,
      affectedSquares,
      messages,
      errors: ['No valid squares to spawn piece'],
      executionTime: 0,
    };
  }

  /**
   * Execute destroy piece operation
   */
  private executeDestroyPiece(
    step: EffectStep,
    context: EffectContext
  ): EffectResult {
    const squares = step.selector
      ? this.selectSquares(step.selector, context)
      : [];
    const affectedSquares: string[] = [];
    const messages: string[] = [];

    let newGameState = context.gameState;

    for (const square of squares) {
      const coords = squareToCoords(square);
      if (context.gameState.position.board[coords.row]?.[coords.col] !== null) {
        const piece = context.gameState.position.board[coords.row]![coords.col];

        // Create new game state with destroyed piece
        const newBoard = newGameState.position.board.map(row => [...row]);
        newBoard[coords.row]![coords.col] = null;

        const newPosition: Position = {
          ...newGameState.position,
          board: newBoard,
        };

        newGameState = {
          ...newGameState,
          position: newPosition,
        };

        affectedSquares.push(square);
        messages.push(`Destroyed ${piece} on ${square}`);
      }
    }

    return {
      success: affectedSquares.length > 0,
      newGameState: affectedSquares.length > 0 ? newGameState : undefined,
      affectedSquares,
      messages,
      errors: affectedSquares.length === 0 ? ['No pieces to destroy'] : [],
      executionTime: 0,
    };
  }

  /**
   * Execute explode radius operation
   */
  private executeExplodeRadius(
    step: EffectStep,
    context: EffectContext
  ): EffectResult {
    const centerSquare =
      (step.params?.['center'] as string) || context.triggeringSquare || 'e4';
    const radius = (step.params?.['radius'] as number) || 1;

    const affectedSquares = this.getSquaresInRadius(
      centerSquare,
      radius,
      context
    );
    const messages: string[] = [
      `Explosion at ${centerSquare} with radius ${radius}`,
    ];

    // Destroy all pieces in explosion radius
    let newGameState = context.gameState;

    for (const square of affectedSquares) {
      const coords = squareToCoords(square);
      if (newGameState.position.board[coords.row]?.[coords.col] !== null) {
        const newBoard = newGameState.position.board.map(row => [...row]);
        newBoard[coords.row]![coords.col] = null;

        const newPosition: Position = {
          ...newGameState.position,
          board: newBoard,
        };

        newGameState = {
          ...newGameState,
          position: newPosition,
        };
      }
    }

    return {
      success: true,
      newGameState,
      affectedSquares,
      messages,
      errors: [],
      executionTime: 0,
    };
  }

  /**
   * Execute apply status operation (placeholder)
   */
  private executeApplyStatus(
    step: EffectStep,
    context: EffectContext
  ): EffectResult {
    const status = (step.params?.['status'] as string) || 'burning';
    const squares = step.selector
      ? this.selectSquares(step.selector, context)
      : [];

    return {
      success: true,
      affectedSquares: squares,
      messages: [`Applied ${status} status to ${squares.length} squares`],
      errors: [],
      executionTime: 0,
    };
  }

  /**
   * Execute send message operation
   */
  private executeSendMessage(step: EffectStep): EffectResult {
    const message = (step.params?.['message'] as string) || 'Effect triggered';

    return {
      success: true,
      affectedSquares: [],
      messages: [message],
      errors: [],
      executionTime: 0,
    };
  }

  /**
   * Select squares based on selector
   */
  private selectSquares(
    selector: EffectSelector,
    context: EffectContext
  ): string[] {
    switch (selector.type) {
      case 'AllSquares':
        return this.getAllSquares(context);

      case 'EmptySquares':
        return this.getEmptySquares(context);

      case 'OccupiedSquares':
        return this.getOccupiedSquares(context);

      case 'SquaresInRadius':
        return this.getSquaresInRadius(
          selector.params['center'] as string,
          selector.params['radius'] as number,
          context
        );

      case 'AdjacentSquares':
        return this.getAdjacentSquares(
          selector.params['center'] as string,
          context
        );

      case 'RandomSquares':
        return this.getRandomSquares(
          selector.params['count'] as number,
          context
        );

      case 'SpecificSquares':
        return selector.params['squares'] as string[];

      default:
        return [];
    }
  }

  /**
   * Get all squares on the board
   */
  private getAllSquares(context: EffectContext): string[] {
    const squares: string[] = [];
    const board = context.gameState.position.board;

    for (let row = 0; row < board.length; row++) {
      for (let col = 0; col < board[row]!.length; col++) {
        squares.push(coordsToSquare(row, col));
      }
    }

    return squares;
  }

  /**
   * Get empty squares
   */
  private getEmptySquares(context: EffectContext): string[] {
    const squares: string[] = [];
    const board = context.gameState.position.board;

    for (let row = 0; row < board.length; row++) {
      for (let col = 0; col < board[row]!.length; col++) {
        if (board[row]![col] === null) {
          squares.push(coordsToSquare(row, col));
        }
      }
    }

    return squares;
  }

  /**
   * Get occupied squares
   */
  private getOccupiedSquares(context: EffectContext): string[] {
    const squares: string[] = [];
    const board = context.gameState.position.board;

    for (let row = 0; row < board.length; row++) {
      for (let col = 0; col < board[row]!.length; col++) {
        if (board[row]![col] !== null) {
          squares.push(coordsToSquare(row, col));
        }
      }
    }

    return squares;
  }

  /**
   * Get squares within radius of center
   */
  private getSquaresInRadius(
    center: string,
    radius: number,
    context: EffectContext
  ): string[] {
    const squares: string[] = [];
    const centerCoords = squareToCoords(center);
    const board = context.gameState.position.board;

    for (let row = 0; row < board.length; row++) {
      const boardRow = board[row];
      if (!boardRow) continue;
      for (let col = 0; col < boardRow.length; col++) {
        const distance = Math.max(
          Math.abs(row - centerCoords.row),
          Math.abs(col - centerCoords.col)
        );

        if (distance <= radius) {
          squares.push(coordsToSquare(row, col));
        }
      }
    }

    return squares;
  }

  /**
   * Get adjacent squares
   */
  private getAdjacentSquares(center: string, context: EffectContext): string[] {
    return this.getSquaresInRadius(center, 1, context).filter(
      square => square !== center
    );
  }

  /**
   * Get random squares
   */
  private getRandomSquares(count: number, context: EffectContext): string[] {
    const allSquares = this.getAllSquares(context);
    return context.rng.shuffle(allSquares).slice(0, count);
  }

  /**
   * Evaluate a condition
   */
  private evaluateCondition(
    condition: EffectCondition,
    context: Partial<EffectContext>
  ): boolean {
    if (!context.gameState) return false;

    switch (condition['type']) {
      case 'PieceType':
        return this.evaluatePieceTypeCondition(condition, context);

      case 'RandomChance':
        return this.evaluateRandomChanceCondition(condition);

      default:
        return true; // Default to true for unknown conditions
    }
  }

  /**
   * Evaluate piece type condition
   */
  private evaluatePieceTypeCondition(
    condition: EffectCondition,
    context: Partial<EffectContext>
  ): boolean {
    const expectedType = condition.params?.['type'] as string;
    const square =
      (condition.params?.['square'] as string) || context.triggeringSquare;

    if (!square || !context.gameState || !expectedType) return false;

    const coords = squareToCoords(square);
    const piece = context.gameState.position.board[coords.row]?.[coords.col];

    if (!piece) return false;

    const { pieceTypeId } = decodePiece(piece);
    return pieceTypeId === expectedType;
  }

  /**
   * Evaluate random chance condition
   */
  private evaluateRandomChanceCondition(condition: EffectCondition): boolean {
    const chance = (condition.params?.['chance'] as number) || 0.5;
    const rng = new SeededRNG();

    return rng.nextBoolean(chance);
  }

  /**
   * Generate unique execution ID
   */
  private generateExecutionId(): string {
    return `effect_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get execution history
   */
  getExecutionHistory(): EffectExecution[] {
    return [...this.executionQueue];
  }

  /**
   * Clear execution history
   */
  clearExecutionHistory(): void {
    this.executionQueue = [];
  }
}

/**
 * Create example effects for testing
 */
export function createExampleEffects(): Effect[] {
  return [
    {
      id: 'explode_on_capture',
      name: 'Explode on Capture',
      plan: {
        trigger: {
          event: 'OnCapture',
          priority: 100,
        },
        steps: [
          {
            op: 'ExplodeRadius',
            params: { radius: 1 },
          },
          {
            op: 'SendMessage',
            params: { message: 'Boom! Explosion triggered by capture!' },
          },
        ],
        priority: 100,
      },
      version: 1,
    },
    {
      id: 'spawn_on_promotion',
      name: 'Spawn Piece on Promotion',
      plan: {
        trigger: {
          event: 'OnPromotion',
          priority: 50,
        },
        steps: [
          {
            op: 'SpawnPiece',
            params: { pieceType: 'pawn', color: 'white' },
            selector: {
              type: 'RandomSquares',
              params: { count: 1 },
            },
          },
        ],
        priority: 50,
      },
      version: 1,
    },
    {
      id: 'burning_status',
      name: 'Apply Burning Status',
      plan: {
        trigger: {
          event: 'OnTurnStart',
          condition: {
            type: 'RandomChance',
            params: { chance: 0.1 },
          },
          priority: 25,
        },
        steps: [
          {
            op: 'ApplyStatus',
            params: { status: 'burning' },
            selector: {
              type: 'RandomSquares',
              params: { count: 2 },
            },
          },
        ],
        priority: 25,
      },
      version: 1,
    },
  ];
}
