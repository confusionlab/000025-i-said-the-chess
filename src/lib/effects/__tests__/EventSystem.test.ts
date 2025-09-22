/**
 * Tests for EventSystem
 */

import { EventSystem } from '../EventSystem';
import { GameContext } from '../types';

describe('EventSystem', () => {
  let eventSystem: EventSystem;
  let mockContext: GameContext;

  beforeEach(() => {
    eventSystem = new EventSystem();
    mockContext = {
      gameState: {
        pieces: [],
      },
      event: 'OnMove',
      sourcePiece: {
        id: 'knight-1',
        name: 'Knight',
        type: 'knight',
        color: 'white',
      },
      targetPiece: {
        id: 'pawn-1',
        name: 'Pawn',
        type: 'pawn',
        color: 'black',
      },
    };
  });

  describe('Event Listener Management', () => {
    test('should add event listener', () => {
      const mockListener = jest.fn().mockResolvedValue(undefined);
      const listenerId = eventSystem.addEventListener('OnMove', mockListener);

      expect(listenerId).toBeDefined();
      expect(eventSystem.hasListeners('OnMove')).toBe(true);
      expect(eventSystem.getListenerCount('OnMove')).toBe(1);
    });

    test('should add event listener with options', () => {
      const mockListener = jest.fn().mockResolvedValue(undefined);
      const listenerId = eventSystem.addEventListener('OnMove', mockListener, {
        priority: 100,
        once: true,
        id: 'test-listener',
      });

      expect(listenerId).toBe('test-listener');
      expect(eventSystem.getListenerCount('OnMove')).toBe(1);
    });

    test('should remove event listener', () => {
      const mockListener = jest.fn().mockResolvedValue(undefined);
      const listenerId = eventSystem.addEventListener('OnMove', mockListener);

      expect(eventSystem.removeEventListener('OnMove', listenerId)).toBe(true);
      expect(eventSystem.hasListeners('OnMove')).toBe(false);
    });

    test('should remove all listeners for an event', () => {
      const mockListener1 = jest.fn().mockResolvedValue(undefined);
      const mockListener2 = jest.fn().mockResolvedValue(undefined);

      eventSystem.addEventListener('OnMove', mockListener1);
      eventSystem.addEventListener('OnMove', mockListener2);

      expect(eventSystem.getListenerCount('OnMove')).toBe(2);
      expect(eventSystem.removeAllListeners('OnMove')).toBe(2);
      expect(eventSystem.hasListeners('OnMove')).toBe(false);
    });

    test('should sort listeners by priority', () => {
      const executionOrder: string[] = [];

      const lowPriorityListener = jest.fn().mockImplementation(() => {
        executionOrder.push('low');
        return Promise.resolve();
      });

      const highPriorityListener = jest.fn().mockImplementation(() => {
        executionOrder.push('high');
        return Promise.resolve();
      });

      eventSystem.addEventListener('OnMove', lowPriorityListener, {
        priority: 10,
      });
      eventSystem.addEventListener('OnMove', highPriorityListener, {
        priority: 100,
      });

      eventSystem.triggerEvent('OnMove', mockContext);

      expect(executionOrder).toEqual(['high', 'low']);
    });
  });

  describe('Event Triggering', () => {
    test('should trigger event and execute listeners', async () => {
      const mockListener = jest.fn().mockResolvedValue(undefined);
      eventSystem.addEventListener('OnMove', mockListener);

      await eventSystem.triggerEvent('OnMove', mockContext);

      expect(mockListener).toHaveBeenCalledWith(mockContext);
    });

    test('should handle multiple listeners for same event', async () => {
      const mockListener1 = jest.fn().mockResolvedValue(undefined);
      const mockListener2 = jest.fn().mockResolvedValue(undefined);

      eventSystem.addEventListener('OnMove', mockListener1);
      eventSystem.addEventListener('OnMove', mockListener2);

      await eventSystem.triggerEvent('OnMove', mockContext);

      expect(mockListener1).toHaveBeenCalledWith(mockContext);
      expect(mockListener2).toHaveBeenCalledWith(mockContext);
    });

    test('should handle listener errors gracefully', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      const mockListener1 = jest
        .fn()
        .mockRejectedValue(new Error('Listener failed'));
      const mockListener2 = jest.fn().mockResolvedValue(undefined);

      eventSystem.addEventListener('OnMove', mockListener1);
      eventSystem.addEventListener('OnMove', mockListener2);

      await eventSystem.triggerEvent('OnMove', mockContext);

      expect(mockListener1).toHaveBeenCalledWith(mockContext);
      expect(mockListener2).toHaveBeenCalledWith(mockContext);
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });

    test('should remove one-time listeners after execution', async () => {
      const mockListener = jest.fn().mockResolvedValue(undefined);
      eventSystem.addEventListener('OnMove', mockListener, { once: true });

      expect(eventSystem.getListenerCount('OnMove')).toBe(1);

      await eventSystem.triggerEvent('OnMove', mockContext);

      expect(mockListener).toHaveBeenCalledWith(mockContext);
      expect(eventSystem.getListenerCount('OnMove')).toBe(0);
    });
  });

  describe('Event Statistics', () => {
    test('should track event statistics', async () => {
      const mockListener = jest.fn().mockResolvedValue(undefined);
      eventSystem.addEventListener('OnMove', mockListener);
      eventSystem.addEventListener('OnCapture', mockListener);

      await eventSystem.triggerEvent('OnMove', mockContext);
      await eventSystem.triggerEvent('OnMove', mockContext);
      await eventSystem.triggerEvent('OnCapture', mockContext);

      const stats = eventSystem.getStats();

      expect(stats.totalEvents).toBe(3);
      expect(stats.eventsByType.get('OnMove')).toBe(2);
      expect(stats.eventsByType.get('OnCapture')).toBe(1);
      expect(stats.listenersByType.get('OnMove')).toBe(1);
      expect(stats.listenersByType.get('OnCapture')).toBe(1);
    });

    test('should get recent events', async () => {
      const mockListener = jest.fn().mockResolvedValue(undefined);
      eventSystem.addEventListener('OnMove', mockListener);

      await eventSystem.triggerEvent('OnMove', mockContext);
      await eventSystem.triggerEvent('OnMove', mockContext);

      const recentEvents = eventSystem.getRecentEvents(1);

      expect(recentEvents).toHaveLength(1);
      expect(recentEvents[0].event).toBe('OnMove');
    });

    test('should clear event history', async () => {
      const mockListener = jest.fn().mockResolvedValue(undefined);
      eventSystem.addEventListener('OnMove', mockListener);

      await eventSystem.triggerEvent('OnMove', mockContext);

      expect(eventSystem.getStats().totalEvents).toBe(1);

      eventSystem.clearHistory();

      expect(eventSystem.getStats().totalEvents).toBe(0);
    });
  });

  describe('Event Context Management', () => {
    test('should sanitize context for logging', async () => {
      const mockListener = jest.fn().mockResolvedValue(undefined);
      eventSystem.addEventListener('OnMove', mockListener);

      await eventSystem.triggerEvent('OnMove', mockContext);

      const recentEvents = eventSystem.getRecentEvents(1);
      const sanitizedContext = recentEvents[0].context;

      expect(sanitizedContext).toHaveProperty('event');
      expect(sanitizedContext).toHaveProperty('sourcePiece');
      expect(sanitizedContext).toHaveProperty('targetPiece');
      expect(sanitizedContext.sourcePiece).toHaveProperty('id');
      expect(sanitizedContext.sourcePiece).toHaveProperty('name');
      expect(sanitizedContext.sourcePiece).toHaveProperty('type');
    });
  });

  describe('Execution State', () => {
    test('should track execution state', () => {
      expect(eventSystem.isCurrentlyExecuting()).toBe(false);
    });

    test('should prevent concurrent execution', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      const mockListener = jest
        .fn()
        .mockImplementation(
          () => new Promise(resolve => setTimeout(resolve, 100))
        );

      eventSystem.addEventListener('OnMove', mockListener);

      // Trigger two events simultaneously
      const promise1 = eventSystem.triggerEvent('OnMove', mockContext);
      const promise2 = eventSystem.triggerEvent('OnMove', mockContext);

      await Promise.all([promise1, promise2]);

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('triggered while already executing')
      );

      consoleSpy.mockRestore();
    });
  });
});
