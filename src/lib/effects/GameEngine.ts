/**
 * Game Engine - Central hub for managing commands, events, and effect execution
 * Provides a pure piece-based effects system where pieces contain effect configurations
 * and the engine provides execution capabilities for predefined commands.
 */

import { GameContext, CommandHandler, EventListener } from './types';

export class GameEngine {
  private commands: Map<string, CommandHandler> = new Map();
  private eventListeners: Map<string, EventListener[]> = new Map();
  private isExecuting: boolean = false;
  private executionCount: number = 0;
  private maxExecutionsPerTurn: number = 1000;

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
   */
  addEventListener(event: string, listener: EventListener): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }

    this.eventListeners.get(event)!.push(listener);
    console.log(`Added event listener for: ${event}`);
  }

  /**
   * Remove an event listener
   * @param event - Event name
   * @param listener - Listener function to remove
   */
  removeEventListener(event: string, listener: EventListener): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
        console.log(`Removed event listener for: ${event}`);
      }
    }
  }

  /**
   * Trigger an event and execute all listeners
   * @param event - Event name to trigger
   * @param context - Game context
   */
  async triggerEvent(event: string, context: GameContext): Promise<void> {
    if (this.isExecuting) {
      console.warn(
        `Event '${event}' triggered while already executing. Skipping...`
      );
      return;
    }

    this.isExecuting = true;
    this.executionCount = 0;

    try {
      console.log(`Triggering event: ${event}`, {
        context: this.sanitizeContext(context),
      });

      const listeners = this.eventListeners.get(event) || [];
      for (const listener of listeners) {
        if (this.executionCount >= this.maxExecutionsPerTurn) {
          console.warn(
            `Maximum executions per turn reached (${this.maxExecutionsPerTurn}). Stopping event processing.`
          );
          break;
        }

        try {
          await listener(context);
          this.executionCount++;
        } catch (error) {
          console.error(`Event listener failed for '${event}':`, error);
        }
      }

      console.log(
        `Event '${event}' completed. Executed ${this.executionCount} listeners.`
      );
    } finally {
      this.isExecuting = false;
      this.executionCount = 0;
    }
  }

  /**
   * Execute effects for a specific piece
   * @param piece - Piece with effects to execute
   * @param event - Event that triggered the effects
   * @param context - Game context
   */
  async executePieceEffects(
    piece: any,
    event: string,
    context: GameContext
  ): Promise<void> {
    if (!piece.effects || !Array.isArray(piece.effects)) {
      return;
    }

    // Filter effects that match the event
    const matchingEffects = piece.effects.filter(
      (effect: any) => effect.trigger && effect.trigger.event === event
    );

    if (matchingEffects.length === 0) {
      return;
    }

    // Sort by priority (higher priority first)
    matchingEffects.sort(
      (a: any, b: any) => (b.priority || 0) - (a.priority || 0)
    );

    console.log(
      `Executing ${matchingEffects.length} effects for piece '${piece.name}' on event '${event}'`
    );

    for (const effect of matchingEffects) {
      if (this.executionCount >= this.maxExecutionsPerTurn) {
        console.warn(
          `Maximum executions per turn reached. Stopping effect execution.`
        );
        break;
      }

      try {
        await this.executeEffect(effect, context);
        this.executionCount++;
      } catch (error) {
        console.error(`Effect '${effect.id || 'unnamed'}' failed:`, error);
      }
    }
  }

  /**
   * Execute all effects for all pieces
   * @param event - Event that triggered the effects
   * @param context - Game context
   */
  async executeAllEffects(event: string, context: GameContext): Promise<void> {
    if (!context.gameState || !context.gameState.pieces) {
      console.warn('No pieces found in game state. Skipping effect execution.');
      return;
    }

    const pieces = Array.isArray(context.gameState.pieces)
      ? context.gameState.pieces
      : Object.values(context.gameState.pieces);

    console.log(
      `Executing effects for ${pieces.length} pieces on event '${event}'`
    );

    for (const piece of pieces) {
      await this.executePieceEffects(piece, event, context);
    }
  }

  /**
   * Execute a single effect
   * @param effect - Effect configuration
   * @param context - Game context
   */
  private async executeEffect(
    effect: any,
    context: GameContext
  ): Promise<void> {
    if (!effect.commands || !Array.isArray(effect.commands)) {
      console.warn(
        `Effect '${effect.id || 'unnamed'}' has no commands. Skipping.`
      );
      return;
    }

    console.log(`Executing effect: ${effect.name || effect.id || 'unnamed'}`);

    for (const command of effect.commands) {
      if (!command.command) {
        console.warn(
          `Command missing name in effect '${effect.id || 'unnamed'}'. Skipping.`
        );
        continue;
      }

      try {
        await this.executeCommand(
          command.command,
          command.params || {},
          context
        );
      } catch (error) {
        console.error(
          `Command '${command.command}' failed in effect '${effect.id || 'unnamed'}':`,
          error
        );
        // Continue with next command even if one fails
      }
    }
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
    for (const [event, listeners] of this.eventListeners.entries()) {
      result.set(event, listeners.length);
    }
    return result;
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
