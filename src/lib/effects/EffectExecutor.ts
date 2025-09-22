/**
 * Effect Executor - Manages piece effect execution
 * Provides effect filtering, command execution pipeline, and error handling
 */

import { GameContext, Piece, Effect } from './types';

export interface EffectExecutionResult {
  effectId: string;
  success: boolean;
  commandsExecuted: number;
  executionTime: number;
  errors: string[];
  startTime: Date;
  endTime: Date;
}

export interface EffectFilterOptions {
  event?: string;
  pieceType?: string;
  pieceColor?: 'white' | 'black' | 'neutral';
  isObjectPiece?: boolean;
  priority?: { min?: number; max?: number };
  customFilter?: (effect: Effect, context: GameContext) => boolean;
}

export interface ExecutionStats {
  totalEffects: number;
  successfulEffects: number;
  failedEffects: number;
  averageExecutionTime: number;
  effectsByType: Map<string, number>;
  errorsByType: Map<string, number>;
}

export class EffectExecutor {
  private executionHistory: EffectExecutionResult[] = [];
  private maxHistorySize: number = 1000;
  private isExecuting: boolean = false;
  private executionCount: number = 0;
  private maxExecutionsPerTurn: number = 1000;

  constructor(
    private commandExecutor: (
      command: string,
      params: any,
      context: GameContext
    ) => Promise<any>
  ) {}

  /**
   * Execute effects for a specific piece
   * @param piece - Piece with effects to execute
   * @param event - Event that triggered the effects
   * @param context - Game context
   * @param options - Filtering options
   * @returns Array of execution results
   */
  async executePieceEffects(
    piece: Piece,
    event: string,
    context: GameContext,
    options: EffectFilterOptions = {}
  ): Promise<EffectExecutionResult[]> {
    console.log(`[DEBUG] EffectExecutor.executePieceEffects called for piece: ${piece.name}, event: ${event}`);
    console.log(`[DEBUG] Piece effects:`, piece.effects);
    
    if (!piece.effects || !Array.isArray(piece.effects)) {
      console.log(`[DEBUG] No effects found for piece: ${piece.name}`);
      return [];
    }

    // Filter effects based on event and options
    const matchingEffects = this.filterEffects(
      piece.effects,
      event,
      context,
      options
    );
    
    console.log(`[DEBUG] Found ${matchingEffects.length} matching effects for event: ${event}`);

    if (matchingEffects.length === 0) {
      return [];
    }

    // Sort by priority (higher priority first)
    const sortedEffects = this.sortEffectsByPriority(matchingEffects);

    console.log(
      `Executing ${sortedEffects.length} effects for piece '${piece.name}' on event '${event}'`
    );

    const results: EffectExecutionResult[] = [];

    for (const effect of sortedEffects) {
      if (this.executionCount >= this.maxExecutionsPerTurn) {
        console.warn(
          `Maximum executions per turn reached. Stopping effect execution.`
        );
        break;
      }

      const result = await this.executeEffect(effect, context);
      results.push(result);
      this.executionCount++;

      // Stop execution if effect failed and has stopOnError flag
      if (!result.success && (effect as any).metadata?.stopOnError) {
        console.warn(
          `Effect '${effect.id}' failed and stopOnError is true. Stopping execution.`
        );
        break;
      }
    }

    return results;
  }

  /**
   * Execute all effects for all pieces
   * @param pieces - Array of pieces
   * @param event - Event that triggered the effects
   * @param context - Game context
   * @param options - Filtering options
   * @returns Array of execution results
   */
  async executeAllEffects(
    pieces: Piece[],
    event: string,
    context: GameContext,
    options: EffectFilterOptions = {}
  ): Promise<EffectExecutionResult[]> {
    console.log(
      `Executing effects for ${pieces.length} pieces on event '${event}'`
    );

    const allResults: EffectExecutionResult[] = [];

    for (const piece of pieces) {
      const pieceResults = await this.executePieceEffects(
        piece,
        event,
        context,
        options
      );
      allResults.push(...pieceResults);
    }

    return allResults;
  }

  /**
   * Execute a single effect
   * @param effect - Effect to execute
   * @param context - Game context
   * @returns Execution result
   */
  private async executeEffect(
    effect: Effect,
    context: GameContext
  ): Promise<EffectExecutionResult> {
    const startTime = new Date();
    const result: EffectExecutionResult = {
      effectId: effect.id,
      success: true,
      commandsExecuted: 0,
      executionTime: 0,
      errors: [],
      startTime,
      endTime: startTime,
    };

    try {
      if (!effect.commands || !Array.isArray(effect.commands)) {
        result.errors.push('Effect has no commands');
        result.success = false;
        return result;
      }

      console.log(`Executing effect: ${effect.name || effect.id || 'unnamed'}`);

      // Execute each command in the effect
      for (const command of effect.commands) {
        if (!command.command) {
          result.errors.push('Command missing name');
          continue;
        }

        try {
          await this.commandExecutor(
            command.command,
            command.params || {},
            context
          );
          result.commandsExecuted++;
        } catch (error) {
          const errorMessage = `Command '${command.command}' failed: ${(error as Error).message}`;
          result.errors.push(errorMessage);
          console.error(errorMessage, error);

          // Continue with next command unless stopOnError is set
          if ((effect as any).metadata?.stopOnError) {
            result.success = false;
            break;
          }
        }
      }

      // Mark as failed if any commands failed and stopOnError is true
      if (result.errors.length > 0 && (effect as any).metadata?.stopOnError) {
        result.success = false;
      }
    } catch (error) {
      const errorMessage = `Effect '${effect.id}' execution failed: ${(error as Error).message}`;
      result.errors.push(errorMessage);
      result.success = false;
      console.error(errorMessage, error);
    } finally {
      result.endTime = new Date();
      result.executionTime =
        result.endTime.getTime() - result.startTime.getTime();
      this.recordExecution(result);
    }

    return result;
  }

  /**
   * Filter effects based on event and options
   * @param effects - Array of effects to filter
   * @param event - Event name
   * @param context - Game context
   * @param options - Filtering options
   * @returns Filtered effects
   */
  private filterEffects(
    effects: Effect[],
    event: string,
    context: GameContext,
    options: EffectFilterOptions
  ): Effect[] {
    console.log(`[DEBUG] filterEffects called with event: ${event}, ${effects.length} effects`);
    
    return effects.filter(effect => {
      console.log(`[DEBUG] Checking effect: ${effect.name}, trigger event: ${effect.trigger.event}`);
      
      // Filter by event
      if (effect.trigger.event !== event) {
        console.log(`[DEBUG] Effect ${effect.name} filtered out - event mismatch: ${effect.trigger.event} !== ${event}`);
        return false;
      }
      
      console.log(`[DEBUG] Effect ${effect.name} passed event filter`);

      // Filter by piece type
      if (
        options.pieceType &&
        context.sourcePiece?.type !== options.pieceType
      ) {
        return false;
      }

      // Filter by piece color
      if (
        options.pieceColor &&
        context.sourcePiece?.color !== options.pieceColor
      ) {
        return false;
      }

      // Filter by object piece status
      if (
        options.isObjectPiece !== undefined &&
        context.sourcePiece?.is_object_piece !== options.isObjectPiece
      ) {
        return false;
      }

      // Filter by priority range
      if (options.priority) {
        const effectPriority = effect.priority || 0;
        if (
          options.priority.min !== undefined &&
          effectPriority < options.priority.min
        ) {
          return false;
        }
        if (
          options.priority.max !== undefined &&
          effectPriority > options.priority.max
        ) {
          return false;
        }
      }

      // Custom filter
      if (options.customFilter && !options.customFilter(effect, context)) {
        return false;
      }

      // Check when conditions
      if (
        effect.trigger.when &&
        !this.evaluateWhenCondition(effect.trigger.when, context)
      ) {
        return false;
      }

      return true;
    });
  }

  /**
   * Evaluate when condition
   * @param when - When condition object
   * @param context - Game context
   * @returns True if condition is met
   */
  private evaluateWhenCondition(when: any, context: GameContext): boolean {
    try {
      // Simple condition evaluation
      // This could be enhanced with a more sophisticated condition engine

      // Check source piece conditions
      if (when.sourcePieceId) {
        const actualId = context.sourcePiece?.id || '';
        const actualTypeId =
          (context.sourcePiece as any)?.metadata?.pieceTypeId ||
          context.sourcePiece?.type ||
          '';
        const actualIdPrefix = actualId.includes('-')
          ? actualId.split('-')[0]
          : actualId;

        const wanted = String(when.sourcePieceId);
        const matches =
          actualId === wanted ||
          actualTypeId === wanted ||
          actualIdPrefix === wanted;

        if (!matches) {
          return false;
        }
      }

      if (
        when.sourcePieceType &&
        context.sourcePiece?.type !== when.sourcePieceType
      ) {
        return false;
      }

      if (
        when.sourcePieceColor &&
        context.sourcePiece?.color !== when.sourcePieceColor
      ) {
        return false;
      }

      if (
        when.sourcePieceIsObject !== undefined &&
        context.sourcePiece?.is_object_piece !== when.sourcePieceIsObject
      ) {
        return false;
      }

      // Check target piece conditions
      if (
        when.targetPieceType &&
        context.targetPiece?.type !== when.targetPieceType
      ) {
        return false;
      }

      if (
        when.targetPieceColor &&
        context.targetPiece?.color !== when.targetPieceColor
      ) {
        return false;
      }

      if (
        when.targetPieceIsObject !== undefined &&
        context.targetPiece?.is_object_piece !== when.targetPieceIsObject
      ) {
        return false;
      }

      // Check game state conditions
      if (
        when.gameStatus &&
        context.gameState.metadata?.['gameStatus'] !== when.gameStatus
      ) {
        return false;
      }

      if (
        when.currentTurn &&
        context.gameState.metadata?.['currentTurn'] !== when.currentTurn
      ) {
        return false;
      }

      // Check carrying conditions
      if (when.hasCarriedObject) {
        const carriedObjects = context.gameState.metadata?.carriedObjects || {};
        const sourcePieceId = context.sourcePiece?.id;
        if (!sourcePieceId || !carriedObjects[sourcePieceId]) {
          return false;
        }
        const hasObject = carriedObjects[sourcePieceId].some(
          (obj: any) => obj.objectType === when.hasCarriedObject
        );
        if (!hasObject) {
          return false;
        }
      }

      // Check custom conditions
      if (when.custom && typeof when.custom === 'function') {
        return when.custom(context);
      }

      return true;
    } catch (error) {
      console.error('Error evaluating when condition:', error);
      return false;
    }
  }

  /**
   * Sort effects by priority
   * @param effects - Array of effects to sort
   * @returns Sorted effects
   */
  private sortEffectsByPriority(effects: Effect[]): Effect[] {
    return [...effects].sort((a, b) => (b.priority || 0) - (a.priority || 0));
  }

  /**
   * Record execution result
   * @param result - Execution result to record
   */
  private recordExecution(result: EffectExecutionResult): void {
    this.executionHistory.push(result);

    // Trim history if it exceeds max size
    if (this.executionHistory.length > this.maxHistorySize) {
      this.executionHistory = this.executionHistory.slice(-this.maxHistorySize);
    }
  }

  /**
   * Get execution statistics
   * @returns Execution statistics
   */
  getStats(): ExecutionStats {
    const totalEffects = this.executionHistory.length;
    const successfulEffects = this.executionHistory.filter(
      r => r.success
    ).length;
    const failedEffects = totalEffects - successfulEffects;

    const averageExecutionTime =
      totalEffects > 0
        ? this.executionHistory.reduce((sum, r) => sum + r.executionTime, 0) /
          totalEffects
        : 0;

    const effectsByType = new Map<string, number>();
    const errorsByType = new Map<string, number>();

    for (const result of this.executionHistory) {
      // Count effects by type (using effect ID as type for now)
      const effectType = result.effectId.split('_')[0] || 'unknown';
      effectsByType.set(effectType, (effectsByType.get(effectType) || 0) + 1);

      // Count errors by type
      if (!result.success) {
        for (const error of result.errors) {
          const errorType = error.split(':')[0] || 'unknown';
          errorsByType.set(errorType, (errorsByType.get(errorType) || 0) + 1);
        }
      }
    }

    return {
      totalEffects,
      successfulEffects,
      failedEffects,
      averageExecutionTime,
      effectsByType,
      errorsByType,
    };
  }

  /**
   * Get recent executions
   * @param count - Number of recent executions to return
   * @returns Array of recent execution results
   */
  getRecentExecutions(count: number = 10): EffectExecutionResult[] {
    return this.executionHistory.slice(-count);
  }

  /**
   * Clear execution history
   */
  clearHistory(): void {
    this.executionHistory = [];
    console.log('Effect execution history cleared');
  }

  /**
   * Set maximum history size
   * @param size - Maximum number of executions to keep in history
   */
  setMaxHistorySize(size: number): void {
    this.maxHistorySize = size;
    console.log(`Max execution history size set to: ${size}`);
  }

  /**
   * Set maximum executions per turn
   * @param max - Maximum number of executions per turn
   */
  setMaxExecutionsPerTurn(max: number): void {
    this.maxExecutionsPerTurn = max;
    console.log(`Max executions per turn set to: ${max}`);
  }

  /**
   * Check if currently executing
   * @returns True if executing
   */
  isCurrentlyExecuting(): boolean {
    return this.isExecuting;
  }

  /**
   * Get execution count for current turn
   * @returns Current execution count
   */
  getExecutionCount(): number {
    return this.executionCount;
  }

  /**
   * Reset execution count (call at start of turn)
   */
  resetExecutionCount(): void {
    this.executionCount = 0;
  }
}
