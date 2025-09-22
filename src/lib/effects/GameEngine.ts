/**
 * Game Engine - Central hub for managing commands, events, and effect execution
 * Provides a pure piece-based effects system where pieces contain effect configurations
 * and the engine provides execution capabilities for predefined commands.
 */

import { GameContext, CommandHandler, EventListener } from './types';
import { EventSystem } from './EventSystem';
import { EffectExecutor, EffectFilterOptions } from './EffectExecutor';

export class GameEngine {
  private commands: Map<string, CommandHandler> = new Map();
  private eventSystem: EventSystem;
  private effectExecutor: EffectExecutor;
  private isExecuting: boolean = false;
  private executionCount: number = 0;
  private maxExecutionsPerTurn: number = 1000;

  constructor() {
    this.eventSystem = new EventSystem();
    this.effectExecutor = new EffectExecutor(this.executeCommand.bind(this));
  }

  /**
   * Register a command handler
   * @param name - Command name (e.g., 'SendMessage', 'AddCarriedObject')
   * @param handler - Function that executes the command
   */
  registerCommand(name: string, handler: CommandHandler): void {
    if (this.commands.has(name)) {
      console.warn(`Command '${name}' is already registered. Overwriting...`);
    }

    this.commands.set(name, handler);
    console.log(`Registered command: ${name}`);
  }

  /**
   * Unregister a command handler
   * @param name - Command name to remove
   */
  unregisterCommand(name: string): void {
    if (this.commands.delete(name)) {
      console.log(`Unregistered command: ${name}`);
    } else {
      console.warn(`Command '${name}' was not registered`);
    }
  }

  /**
   * Execute a command with parameters
   * @param command - Command name to execute
   * @param params - Command parameters
   * @param context - Game context
   * @returns Promise with command result
   */
  async executeCommand(
    command: string,
    params: any,
    context: GameContext
  ): Promise<any> {
    const handler = this.commands.get(command);

    if (!handler) {
      const error = `Command '${command}' not found. Available commands: ${Array.from(this.commands.keys()).join(', ')}`;
      console.error(error);
      throw new Error(error);
    }

    try {
      console.log(`Executing command: ${command}`, {
        params,
        context: this.sanitizeContext(context),
      });
      const result = await handler(params, context);
      console.log(`Command '${command}' executed successfully`);
      return result;
    } catch (error) {
      console.error(`Command '${command}' failed:`, error);
      throw error;
    }
  }

  /**
   * Add an event listener
   * @param event - Event name to listen for
   * @param listener - Function to call when event occurs
   * @param options - Listener options
   */
  addEventListener(
    event: string,
    listener: EventListener,
    options: { priority?: number; once?: boolean; id?: string } = {}
  ): string {
    return this.eventSystem.addEventListener(event, listener, options);
  }

  /**
   * Remove an event listener
   * @param event - Event name
   * @param listenerId - Listener ID to remove
   */
  removeEventListener(event: string, listenerId: string): boolean {
    return this.eventSystem.removeEventListener(event, listenerId);
  }

  /**
   * Remove all listeners for an event
   * @param event - Event name
   * @returns Number of listeners removed
   */
  removeAllListeners(event: string): number {
    return this.eventSystem.removeAllListeners(event);
  }

  /**
   * Get listener count for an event
   * @param event - Event name
   * @returns Number of listeners
   */
  getListenerCount(event: string): number {
    return this.eventSystem.getListenerCount(event);
  }

  /**
   * Trigger an event and execute all listeners
   * @param event - Event name to trigger
   * @param context - Game context
   */
  async triggerEvent(event: string, context: GameContext): Promise<void> {
    // Allow certain events to execute even when already executing
    const allowedNestedEvents = [
      'OnCapture',
      'OnCaptured',
      'OnMoveStart',
      'OnMoveValidated',
      'OnMoveApplied',
      'OnMoveComplete',
      'OnGameEndCheck',
    ];

    if (this.isExecuting && !allowedNestedEvents.includes(event)) {
      console.warn(
        `Event '${event}' triggered while already executing. Skipping...`
      );
      return;
    }

    const wasExecuting = this.isExecuting;
    if (!wasExecuting) {
      this.isExecuting = true;
      this.executionCount = 0;
    }

    try {
      await this.eventSystem.triggerEvent(event, context);
      if (!wasExecuting) {
        this.executionCount++;
      }
    } finally {
      if (!wasExecuting) {
        this.isExecuting = false;
        this.executionCount = 0;
      }
    }
  }

  /**
   * Execute effects for a specific piece
   * @param piece - Piece with effects to execute
   * @param event - Event that triggered the effects
   * @param context - Game context
   * @param options - Filtering options
   */
  async executePieceEffects(
    piece: any,
    event: string,
    context: GameContext,
    options: EffectFilterOptions = {}
  ): Promise<void> {
    const results = await this.effectExecutor.executePieceEffects(
      piece,
      event,
      context,
      options
    );

    // Log execution results
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    if (results.length > 0) {
      console.log(
        `Effect execution completed: ${successful} successful, ${failed} failed`
      );
    }
  }

  /**
   * Execute all effects for all pieces
   * @param event - Event that triggered the effects
   * @param context - Game context
   * @param options - Filtering options
   */
  async executeAllEffects(
    event: string,
    context: GameContext,
    options: EffectFilterOptions = {}
  ): Promise<void> {
    if (!context.gameState || !context.gameState.pieces) {
      console.warn('No pieces found in game state. Skipping effect execution.');
      return;
    }

    const pieces = Array.isArray(context.gameState.pieces)
      ? context.gameState.pieces
      : Object.values(context.gameState.pieces);

    const results = await this.effectExecutor.executeAllEffects(
      pieces,
      event,
      context,
      options
    );

    // Log execution results
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    console.log(
      `All effects execution completed: ${successful} successful, ${failed} failed`
    );
  }

  /**
   * Get effect execution statistics
   * @returns Effect execution statistics
   */
  getEffectStats() {
    return this.effectExecutor.getStats();
  }

  /**
   * Get recent effect executions
   * @param count - Number of recent executions to return
   * @returns Array of recent execution results
   */
  getRecentEffectExecutions(count: number = 10) {
    return this.effectExecutor.getRecentExecutions(count);
  }

  /**
   * Clear effect execution history
   */
  clearEffectHistory(): void {
    this.effectExecutor.clearHistory();
  }

  /**
   * Set maximum effect executions per turn
   * @param max - Maximum number of effect executions per turn
   */
  setMaxEffectExecutionsPerTurn(max: number): void {
    this.effectExecutor.setMaxExecutionsPerTurn(max);
  }

  /**
   * Get list of registered commands
   * @returns Array of command names
   */
  getRegisteredCommands(): string[] {
    return Array.from(this.commands.keys());
  }

  /**
   * Get list of registered event listeners
   * @returns Map of event names to listener counts
   */
  getEventListeners(): Map<string, number> {
    const result = new Map<string, number>();
    for (const event of this.eventSystem.getEventsWithListeners()) {
      result.set(event, this.eventSystem.getListenerCount(event));
    }
    return result;
  }

  /**
   * Get event system statistics
   * @returns Event statistics
   */
  getEventStats() {
    return this.eventSystem.getStats();
  }

  /**
   * Check if an event has listeners
   * @param event - Event name
   * @returns True if event has listeners
   */
  hasEventListeners(event: string): boolean {
    return this.eventSystem.hasListeners(event);
  }

  /**
   * Get recent events
   * @param count - Number of recent events to return
   * @returns Array of recent events
   */
  getRecentEvents(count: number = 10) {
    return this.eventSystem.getRecentEvents(count);
  }

  /**
   * Clear event history
   */
  clearEventHistory(): void {
    this.eventSystem.clearHistory();
  }

  /**
   * Check if a command is registered
   * @param command - Command name to check
   * @returns True if command is registered
   */
  hasCommand(command: string): boolean {
    return this.commands.has(command);
  }

  /**
   * Get execution statistics
   * @returns Object with execution stats
   */
  getExecutionStats(): {
    isExecuting: boolean;
    executionCount: number;
    maxExecutions: number;
  } {
    return {
      isExecuting: this.isExecuting,
      executionCount: this.executionCount,
      maxExecutions: this.maxExecutionsPerTurn,
    };
  }

  /**
   * Set maximum executions per turn
   * @param max - Maximum number of executions per turn
   */
  setMaxExecutionsPerTurn(max: number): void {
    this.maxExecutionsPerTurn = max;
    console.log(`Set max executions per turn to: ${max}`);
  }

  /**
   * Sanitize context for logging (remove sensitive data)
   * @param context - Game context to sanitize
   * @returns Sanitized context object
   */
  private sanitizeContext(context: GameContext): any {
    return {
      event: context.event,
      sourcePiece: context.sourcePiece
        ? { id: context.sourcePiece.id, name: context.sourcePiece.name }
        : undefined,
      targetPiece: context.targetPiece
        ? { id: context.targetPiece.id, name: context.targetPiece.name }
        : undefined,
      sourceSquare: context.sourceSquare,
      targetSquare: context.targetSquare,
      hasGameState: !!context.gameState,
      hasMetadata: !!context.metadata,
    };
  }
}
