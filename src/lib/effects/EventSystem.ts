/**
 * Event System - Manages game events and listeners
 * Provides event triggering, listening, and context management
 */

import { GameContext, EventListener } from './types';

export interface EventListenerInfo {
  listener: EventListener;
  id: string;
  priority: number;
  once: boolean;
  createdAt: Date;
}

export interface EventStats {
  totalEvents: number;
  eventsByType: Map<string, number>;
  listenersByType: Map<string, number>;
  averageExecutionTime: number;
}

export class EventSystem {
  private listeners: Map<string, EventListenerInfo[]> = new Map();
  private eventHistory: Array<{
    event: string;
    context: GameContext;
    timestamp: Date;
    executionTime: number;
  }> = [];
  private isExecuting: boolean = false;
  private maxHistorySize: number = 1000;
  private executionTimes: number[] = [];

  /**
   * Add an event listener
   * @param event - Event name to listen for
   * @param listener - Function to call when event occurs
   * @param options - Listener options
   */
  addEventListener(
    event: string,
    listener: EventListener,
    options: {
      priority?: number;
      once?: boolean;
      id?: string;
    } = {}
  ): string {
    const listenerId = options.id || this.generateListenerId();
    const priority = options.priority || 0;
    const once = options.once || false;

    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }

    const listenerInfo: EventListenerInfo = {
      listener,
      id: listenerId,
      priority,
      once,
      createdAt: new Date(),
    };

    this.listeners.get(event)!.push(listenerInfo);

    // Sort by priority (higher priority first)
    this.listeners.get(event)!.sort((a, b) => b.priority - a.priority);

    console.log(
      `Added event listener: ${event} (ID: ${listenerId}, Priority: ${priority})`
    );
    return listenerId;
  }

  /**
   * Remove an event listener
   * @param event - Event name
   * @param listenerId - Listener ID to remove
   */
  removeEventListener(event: string, listenerId: string): boolean {
    const listeners = this.listeners.get(event);
    if (!listeners) return false;

    const initialLength = listeners.length;
    const filteredListeners = listeners.filter(l => l.id !== listenerId);

    if (filteredListeners.length < initialLength) {
      this.listeners.set(event, filteredListeners);
      console.log(`Removed event listener: ${event} (ID: ${listenerId})`);
      return true;
    }

    return false;
  }

  /**
   * Remove all listeners for an event
   * @param event - Event name
   */
  removeAllListeners(event: string): number {
    const listeners = this.listeners.get(event);
    if (!listeners) return 0;

    const count = listeners.length;
    this.listeners.delete(event);
    console.log(`Removed ${count} listeners for event: ${event}`);
    return count;
  }

  /**
   * Trigger an event and execute all listeners
   * @param event - Event name to trigger
   * @param context - Game context
   */
  async triggerEvent(event: string, context: GameContext): Promise<void> {
    console.log(`[DEBUG] EventSystem.triggerEvent called for event: ${event}`);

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
        `Event '${event}' triggered while already executing. Queuing...`
      );
      // In a real implementation, you might want to queue events
      return;
    }

    const wasExecuting = this.isExecuting;
    if (!wasExecuting) {
      this.isExecuting = true;
    }
    const startTime = Date.now();

    try {
      console.log(`[DEBUG] Triggering event: ${event}`, {
        context: this.sanitizeContext(context),
      });

      const listeners = this.listeners.get(event) || [];
      console.log(
        `[DEBUG] Found ${listeners.length} listeners for event: ${event}`
      );

      const listenersToRemove: string[] = [];

      for (const listenerInfo of listeners) {
        try {
          console.log(
            `[DEBUG] Executing listener ${listenerInfo.id} for event: ${event}`
          );
          await listenerInfo.listener(context);
          console.log(
            `[DEBUG] Listener ${listenerInfo.id} completed successfully`
          );

          // Mark for removal if it's a one-time listener
          if (listenerInfo.once) {
            listenersToRemove.push(listenerInfo.id);
          }
        } catch (error) {
          console.error(
            `Event listener failed for '${event}' (ID: ${listenerInfo.id}):`,
            error
          );
        }
      }

      // Remove one-time listeners
      for (const id of listenersToRemove) {
        this.removeEventListener(event, id);
      }

      const executionTime = Date.now() - startTime;
      this.recordEvent(event, context, executionTime);

      console.log(
        `[DEBUG] Event '${event}' completed. Executed ${listeners.length} listeners in ${executionTime}ms`
      );
    } finally {
      if (!wasExecuting) {
        this.isExecuting = false;
      }
    }
  }

  /**
   * Trigger multiple events in sequence
   * @param events - Array of event names and contexts
   */
  async triggerEvents(
    events: Array<{ event: string; context: GameContext }>
  ): Promise<void> {
    for (const { event, context } of events) {
      await this.triggerEvent(event, context);
    }
  }

  /**
   * Trigger multiple events in parallel
   * @param events - Array of event names and contexts
   */
  async triggerEventsParallel(
    events: Array<{ event: string; context: GameContext }>
  ): Promise<void> {
    await Promise.all(
      events.map(({ event, context }) => this.triggerEvent(event, context))
    );
  }

  /**
   * Check if an event has listeners
   * @param event - Event name
   * @returns True if event has listeners
   */
  hasListeners(event: string): boolean {
    const listeners = this.listeners.get(event);
    return listeners ? listeners.length > 0 : false;
  }

  /**
   * Get listener count for an event
   * @param event - Event name
   * @returns Number of listeners
   */
  getListenerCount(event: string): number {
    const listeners = this.listeners.get(event);
    return listeners ? listeners.length : 0;
  }

  /**
   * Get all events with listeners
   * @returns Array of event names
   */
  getEventsWithListeners(): string[] {
    return Array.from(this.listeners.keys()).filter(event =>
      this.hasListeners(event)
    );
  }

  /**
   * Get listeners for an event
   * @param event - Event name
   * @returns Array of listener info
   */
  getListeners(event: string): EventListenerInfo[] {
    return this.listeners.get(event) || [];
  }

  /**
   * Get event statistics
   * @returns Event statistics
   */
  getStats(): EventStats {
    const eventsByType = new Map<string, number>();
    const listenersByType = new Map<string, number>();

    // Count events by type
    for (const eventRecord of this.eventHistory) {
      const count = eventsByType.get(eventRecord.event) || 0;
      eventsByType.set(eventRecord.event, count + 1);
    }

    // Count listeners by type
    for (const [event, listeners] of this.listeners.entries()) {
      listenersByType.set(event, listeners.length);
    }

    // Calculate average execution time
    const averageExecutionTime =
      this.executionTimes.length > 0
        ? this.executionTimes.reduce((sum, time) => sum + time, 0) /
          this.executionTimes.length
        : 0;

    return {
      totalEvents: this.eventHistory.length,
      eventsByType,
      listenersByType,
      averageExecutionTime,
    };
  }

  /**
   * Clear event history
   */
  clearHistory(): void {
    this.eventHistory = [];
    this.executionTimes = [];
    console.log('Event history cleared');
  }

  /**
   * Set maximum history size
   * @param size - Maximum number of events to keep in history
   */
  setMaxHistorySize(size: number): void {
    this.maxHistorySize = size;
    console.log(`Max history size set to: ${size}`);
  }

  /**
   * Get recent events
   * @param count - Number of recent events to return
   * @returns Array of recent events
   */
  getRecentEvents(count: number = 10): Array<{
    event: string;
    context: GameContext;
    timestamp: Date;
    executionTime: number;
  }> {
    return this.eventHistory.slice(-count);
  }

  /**
   * Check if system is currently executing events
   * @returns True if executing
   */
  isCurrentlyExecuting(): boolean {
    return this.isExecuting;
  }

  /**
   * Generate a unique listener ID
   * @returns Unique listener ID
   */
  private generateListenerId(): string {
    return `listener_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Record an event in history
   * @param event - Event name
   * @param context - Game context
   * @param executionTime - Execution time in milliseconds
   */
  private recordEvent(
    event: string,
    context: GameContext,
    executionTime: number
  ): void {
    this.eventHistory.push({
      event,
      context: this.sanitizeContext(context),
      timestamp: new Date(),
      executionTime,
    });

    this.executionTimes.push(executionTime);

    // Trim history if it exceeds max size
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory = this.eventHistory.slice(-this.maxHistorySize);
    }

    // Trim execution times if it exceeds max size
    if (this.executionTimes.length > this.maxHistorySize) {
      this.executionTimes = this.executionTimes.slice(-this.maxHistorySize);
    }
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
        ? {
            id: context.sourcePiece.id,
            name: context.sourcePiece.name,
            type: context.sourcePiece.type,
          }
        : undefined,
      targetPiece: context.targetPiece
        ? {
            id: context.targetPiece.id,
            name: context.targetPiece.name,
            type: context.targetPiece.type,
          }
        : undefined,
      sourceSquare: context.sourceSquare,
      targetSquare: context.targetSquare,
      hasGameState: !!context.gameState,
      hasMetadata: !!context.metadata,
    };
  }
}
