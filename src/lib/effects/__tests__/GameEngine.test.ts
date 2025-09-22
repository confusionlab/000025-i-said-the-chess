/**
 * Tests for GameEngine
 */

import { GameEngine } from '../GameEngine';
import { GameContext, Piece } from '../types';

describe('GameEngine', () => {
  let engine: GameEngine;
  let mockContext: GameContext;

  beforeEach(() => {
    engine = new GameEngine();
    mockContext = {
      gameState: {
        pieces: [],
      },
      event: 'OnCapture',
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

  describe('Command Registration', () => {
    test('should register a command', () => {
      const mockHandler = jest.fn().mockResolvedValue('success');
      engine.registerCommand('TestCommand', mockHandler);

      expect(engine.hasCommand('TestCommand')).toBe(true);
      expect(engine.getRegisteredCommands()).toContain('TestCommand');
    });

    test('should unregister a command', () => {
      const mockHandler = jest.fn().mockResolvedValue('success');
      engine.registerCommand('TestCommand', mockHandler);

      expect(engine.hasCommand('TestCommand')).toBe(true);

      engine.unregisterCommand('TestCommand');
      expect(engine.hasCommand('TestCommand')).toBe(false);
    });

    test('should warn when overwriting existing command', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      const mockHandler1 = jest.fn();
      const mockHandler2 = jest.fn();

      engine.registerCommand('TestCommand', mockHandler1);
      engine.registerCommand('TestCommand', mockHandler2);

      expect(consoleSpy).toHaveBeenCalledWith(
        "Command 'TestCommand' is already registered. Overwriting..."
      );
      consoleSpy.mockRestore();
    });
  });

  describe('Command Execution', () => {
    test('should execute a registered command', async () => {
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

    test('should throw error for unregistered command', async () => {
      await expect(
        engine.executeCommand('NonExistentCommand', {}, mockContext)
      ).rejects.toThrow("Command 'NonExistentCommand' not found");
    });

    test('should handle command execution errors', async () => {
      const mockHandler = jest
        .fn()
        .mockRejectedValue(new Error('Command failed'));
      engine.registerCommand('FailingCommand', mockHandler);

      await expect(
        engine.executeCommand('FailingCommand', {}, mockContext)
      ).rejects.toThrow('Command failed');
    });
  });

  describe('Event System', () => {
    test('should add and remove event listeners', () => {
      const mockListener = jest.fn().mockResolvedValue(undefined);

      engine.addEventListener('OnCapture', mockListener);
      expect(engine.getEventListeners().get('OnCapture')).toBe(1);

      engine.removeEventListener('OnCapture', mockListener);
      expect(engine.getEventListeners().get('OnCapture')).toBe(0);
    });

    test('should trigger event and execute listeners', async () => {
      const mockListener = jest.fn().mockResolvedValue(undefined);
      engine.addEventListener('OnCapture', mockListener);

      await engine.triggerEvent('OnCapture', mockContext);

      expect(mockListener).toHaveBeenCalledWith(mockContext);
    });

    test('should handle multiple listeners for same event', async () => {
      const mockListener1 = jest.fn().mockResolvedValue(undefined);
      const mockListener2 = jest.fn().mockResolvedValue(undefined);

      engine.addEventListener('OnCapture', mockListener1);
      engine.addEventListener('OnCapture', mockListener2);

      await engine.triggerEvent('OnCapture', mockContext);

      expect(mockListener1).toHaveBeenCalledWith(mockContext);
      expect(mockListener2).toHaveBeenCalledWith(mockContext);
    });
  });

  describe('Effect Execution', () => {
    test('should execute piece effects for matching event', async () => {
      const mockCommand = jest.fn().mockResolvedValue(undefined);
      engine.registerCommand('TestCommand', mockCommand);

      const mockPiece: Piece = {
        id: 'knight-1',
        name: 'Knight',
        type: 'knight',
        color: 'white',
        effects: [
          {
            id: 'test_effect',
            name: 'Test Effect',
            trigger: { event: 'OnCapture' },
            commands: [
              {
                command: 'TestCommand',
                params: { message: 'Knight captured!' },
              },
            ],
            priority: 100,
          },
        ],
      };

      await engine.executePieceEffects(mockPiece, 'OnCapture', mockContext);

      expect(mockCommand).toHaveBeenCalledWith(
        { message: 'Knight captured!' },
        mockContext
      );
    });

    test('should not execute effects for non-matching event', async () => {
      const mockCommand = jest.fn().mockResolvedValue(undefined);
      engine.registerCommand('TestCommand', mockCommand);

      const mockPiece: Piece = {
        id: 'knight-1',
        name: 'Knight',
        type: 'knight',
        color: 'white',
        effects: [
          {
            id: 'test_effect',
            name: 'Test Effect',
            trigger: { event: 'OnMove' },
            commands: [
              { command: 'TestCommand', params: { message: 'Knight moved!' } },
            ],
          },
        ],
      };

      await engine.executePieceEffects(mockPiece, 'OnCapture', mockContext);

      expect(mockCommand).not.toHaveBeenCalled();
    });

    test('should sort effects by priority', async () => {
      const executionOrder: string[] = [];
      const mockCommand = jest.fn().mockImplementation(params => {
        executionOrder.push(params.id);
        return Promise.resolve();
      });
      engine.registerCommand('TestCommand', mockCommand);

      const mockPiece: Piece = {
        id: 'knight-1',
        name: 'Knight',
        type: 'knight',
        color: 'white',
        effects: [
          {
            id: 'low_priority',
            name: 'Low Priority Effect',
            trigger: { event: 'OnCapture' },
            commands: [{ command: 'TestCommand', params: { id: 'low' } }],
            priority: 10,
          },
          {
            id: 'high_priority',
            name: 'High Priority Effect',
            trigger: { event: 'OnCapture' },
            commands: [{ command: 'TestCommand', params: { id: 'high' } }],
            priority: 100,
          },
        ],
      };

      await engine.executePieceEffects(mockPiece, 'OnCapture', mockContext);

      expect(executionOrder).toEqual(['high', 'low']);
    });
  });

  describe('Execution Statistics', () => {
    test('should track execution statistics', () => {
      const stats = engine.getExecutionStats();

      expect(stats).toEqual({
        isExecuting: false,
        executionCount: 0,
        maxExecutions: 1000,
      });
    });

    test('should allow setting max executions per turn', () => {
      engine.setMaxExecutionsPerTurn(500);

      const stats = engine.getExecutionStats();
      expect(stats.maxExecutions).toBe(500);
    });
  });
});
