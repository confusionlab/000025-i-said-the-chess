/**
 * Tests for EffectExecutor
 */

import { EffectExecutor } from '../EffectExecutor';
import { GameContext, Piece, Effect } from '../types';

describe('EffectExecutor', () => {
  let effectExecutor: EffectExecutor;
  let mockCommandExecutor: jest.Mock;
  let mockContext: GameContext;
  let mockPiece: Piece;

  beforeEach(() => {
    mockCommandExecutor = jest.fn().mockResolvedValue(undefined);
    effectExecutor = new EffectExecutor(mockCommandExecutor);

    mockContext = {
      gameState: {
        pieces: [],
        metadata: {
          gameStatus: 'active',
          currentTurn: 'white',
        },
      },
      event: 'OnMove',
      sourcePiece: {
        id: 'knight-1',
        name: 'Knight',
        type: 'knight',
        color: 'white',
        is_object_piece: false,
        effects: [],
        statuses: [],
      },
      targetPiece: {
        id: 'pawn-1',
        name: 'Pawn',
        type: 'pawn',
        color: 'black',
        is_object_piece: false,
        effects: [],
        statuses: [],
      },
    };

    mockPiece = {
      id: 'knight-1',
      name: 'Knight',
      type: 'knight',
      color: 'white',
      is_object_piece: false,
      effects: [
        {
          id: 'knight_move_effect',
          name: 'Knight Move Effect',
          trigger: { event: 'OnMove' },
          commands: [
            { command: 'SendMessage', params: { message: 'Knight moved!' } },
          ],
          priority: 100,
        },
        {
          id: 'knight_capture_effect',
          name: 'Knight Capture Effect',
          trigger: { event: 'OnCapture' },
          commands: [
            { command: 'SendMessage', params: { message: 'Knight captured!' } },
          ],
          priority: 200,
        },
      ],
      statuses: [],
    };
  });

  describe('Effect Filtering', () => {
    test('should filter effects by event', async () => {
      const results = await effectExecutor.executePieceEffects(
        mockPiece,
        'OnMove',
        mockContext
      );

      expect(results).toHaveLength(1);
      expect(results[0].effectId).toBe('knight_move_effect');
    });

    test('should filter effects by piece type', async () => {
      const results = await effectExecutor.executePieceEffects(
        mockPiece,
        'OnMove',
        mockContext,
        { pieceType: 'knight' }
      );

      expect(results).toHaveLength(1);
    });

    test('should filter effects by piece color', async () => {
      const results = await effectExecutor.executePieceEffects(
        mockPiece,
        'OnMove',
        mockContext,
        { pieceColor: 'white' }
      );

      expect(results).toHaveLength(1);
    });

    test('should filter effects by priority range', async () => {
      const results = await effectExecutor.executePieceEffects(
        mockPiece,
        'OnMove',
        mockContext,
        { priority: { min: 50, max: 150 } }
      );

      expect(results).toHaveLength(1);
    });

    test('should filter effects by custom filter', async () => {
      const customFilter = (effect: Effect) => effect.priority === 100;

      const results = await effectExecutor.executePieceEffects(
        mockPiece,
        'OnMove',
        mockContext,
        { customFilter }
      );

      expect(results).toHaveLength(1);
    });

    test('should evaluate when conditions', async () => {
      const pieceWithWhenCondition = {
        ...mockPiece,
        effects: [
          {
            id: 'conditional_effect',
            name: 'Conditional Effect',
            trigger: {
              event: 'OnMove',
              when: { sourcePieceType: 'knight' },
            },
            commands: [
              { command: 'SendMessage', params: { message: 'Condition met!' } },
            ],
          },
        ],
      };

      const results = await effectExecutor.executePieceEffects(
        pieceWithWhenCondition,
        'OnMove',
        mockContext
      );

      expect(results).toHaveLength(1);
    });
  });

  describe('Command Execution', () => {
    test('should execute commands in order', async () => {
      const pieceWithMultipleCommands = {
        ...mockPiece,
        effects: [
          {
            id: 'multi_command_effect',
            name: 'Multi Command Effect',
            trigger: { event: 'OnMove' },
            commands: [
              { command: 'Command1', params: { message: 'First' } },
              { command: 'Command2', params: { message: 'Second' } },
            ],
          },
        ],
      };

      await effectExecutor.executePieceEffects(
        pieceWithMultipleCommands,
        'OnMove',
        mockContext
      );

      expect(mockCommandExecutor).toHaveBeenCalledTimes(2);
      expect(mockCommandExecutor).toHaveBeenNthCalledWith(
        1,
        'Command1',
        { message: 'First' },
        mockContext
      );
      expect(mockCommandExecutor).toHaveBeenNthCalledWith(
        2,
        'Command2',
        { message: 'Second' },
        mockContext
      );
    });

    test('should handle command execution errors', async () => {
      mockCommandExecutor.mockRejectedValueOnce(new Error('Command failed'));

      const results = await effectExecutor.executePieceEffects(
        mockPiece,
        'OnMove',
        mockContext
      );

      expect(results).toHaveLength(1);
      expect(results[0].success).toBe(true); // Should continue despite error
      expect(results[0].errors).toHaveLength(1);
      expect(results[0].errors[0]).toContain('Command failed');
    });

    test('should stop on error when stopOnError is true', async () => {
      mockCommandExecutor.mockRejectedValueOnce(new Error('Command failed'));

      const pieceWithStopOnError = {
        ...mockPiece,
        effects: [
          {
            id: 'stop_on_error_effect',
            name: 'Stop On Error Effect',
            trigger: { event: 'OnMove' },
            commands: [
              { command: 'FailingCommand', params: {} },
              { command: 'ShouldNotRun', params: {} },
            ],
            metadata: { stopOnError: true },
          },
        ],
      };

      const results = await effectExecutor.executePieceEffects(
        pieceWithStopOnError,
        'OnMove',
        mockContext
      );

      expect(results).toHaveLength(1);
      expect(results[0].success).toBe(false);
      expect(mockCommandExecutor).toHaveBeenCalledTimes(1); // Second command should not run
    });
  });

  describe('Priority Sorting', () => {
    test('should sort effects by priority', async () => {
      const pieceWithMultipleEffects = {
        ...mockPiece,
        effects: [
          {
            id: 'low_priority',
            name: 'Low Priority',
            trigger: { event: 'OnMove' },
            commands: [{ command: 'LowPriority', params: {} }],
            priority: 10,
          },
          {
            id: 'high_priority',
            name: 'High Priority',
            trigger: { event: 'OnMove' },
            commands: [{ command: 'HighPriority', params: {} }],
            priority: 100,
          },
        ],
      };

      const executionOrder: string[] = [];
      mockCommandExecutor.mockImplementation((command: string) => {
        executionOrder.push(command);
        return Promise.resolve();
      });

      await effectExecutor.executePieceEffects(
        pieceWithMultipleEffects,
        'OnMove',
        mockContext
      );

      expect(executionOrder).toEqual(['HighPriority', 'LowPriority']);
    });
  });

  describe('Statistics and History', () => {
    test('should track execution statistics', async () => {
      await effectExecutor.executePieceEffects(
        mockPiece,
        'OnMove',
        mockContext
      );

      const stats = effectExecutor.getStats();

      expect(stats.totalEffects).toBe(1);
      expect(stats.successfulEffects).toBe(1);
      expect(stats.failedEffects).toBe(0);
      expect(stats.averageExecutionTime).toBeGreaterThan(0);
    });

    test('should track recent executions', async () => {
      await effectExecutor.executePieceEffects(
        mockPiece,
        'OnMove',
        mockContext
      );

      const recent = effectExecutor.getRecentExecutions(1);

      expect(recent).toHaveLength(1);
      expect(recent[0].effectId).toBe('knight_move_effect');
      expect(recent[0].success).toBe(true);
    });

    test('should clear history', async () => {
      await effectExecutor.executePieceEffects(
        mockPiece,
        'OnMove',
        mockContext
      );

      expect(effectExecutor.getStats().totalEffects).toBe(1);

      effectExecutor.clearHistory();

      expect(effectExecutor.getStats().totalEffects).toBe(0);
    });
  });

  describe('Execution Limits', () => {
    test('should respect max executions per turn', async () => {
      effectExecutor.setMaxExecutionsPerTurn(1);

      const pieceWithMultipleEffects = {
        ...mockPiece,
        effects: [
          {
            id: 'effect1',
            name: 'Effect 1',
            trigger: { event: 'OnMove' },
            commands: [{ command: 'Command1', params: {} }],
          },
          {
            id: 'effect2',
            name: 'Effect 2',
            trigger: { event: 'OnMove' },
            commands: [{ command: 'Command2', params: {} }],
          },
        ],
      };

      const results = await effectExecutor.executePieceEffects(
        pieceWithMultipleEffects,
        'OnMove',
        mockContext
      );

      expect(results).toHaveLength(1); // Only first effect should execute
    });
  });

  describe('All Effects Execution', () => {
    test('should execute effects for all pieces', async () => {
      const pieces = [mockPiece, { ...mockPiece, id: 'knight-2' }];

      const results = await effectExecutor.executeAllEffects(
        pieces,
        'OnMove',
        mockContext
      );

      expect(results).toHaveLength(2); // One effect per piece
    });
  });
});
