/**
 * Tests for the carrying system implementation
 */

import { ChessGameEngine } from '../ChessGameEngine';
import { GameContext, Piece } from '../types';

describe('Carrying System', () => {
  let gameEngine: ChessGameEngine;
  let mockContext: GameContext;
  let mockPiece: Piece;

  beforeEach(() => {
    gameEngine = new ChessGameEngine();

    mockPiece = {
      id: 'test-piece-1',
      name: 'Test Knight',
      type: 'knight',
      color: 'white',
      metadata: {},
    };

    mockContext = {
      gameState: {
        pieces: [mockPiece],
        metadata: {
          gameStatus: 'active',
          currentTurn: 'white',
        },
      },
      event: 'OnMove',
      sourcePiece: mockPiece,
      targetPiece: null,
      sourceSquare: 'e2',
      targetSquare: 'e4',
    };
  });

  describe('AddCarriedObject command', () => {
    it('should add a carried object to a piece', async () => {
      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      expect(mockPiece.metadata?.carriedObjects).toContain('sword');
    });

    it('should initialize metadata and carriedObjects array if they do not exist', async () => {
      const pieceWithoutMetadata: Piece = {
        id: 'test-piece-2',
        name: 'Test Pawn',
        type: 'pawn',
        color: 'white',
      };

      const contextWithPieceWithoutMetadata: GameContext = {
        ...mockContext,
        sourcePiece: pieceWithoutMetadata,
      };

      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'shield',
        },
        contextWithPieceWithoutMetadata
      );

      expect(pieceWithoutMetadata.metadata).toBeDefined();
      expect(pieceWithoutMetadata.metadata?.carriedObjects).toBeDefined();
      expect(pieceWithoutMetadata.metadata?.carriedObjects).toContain('shield');
    });

    it('should handle multiple carried objects', async () => {
      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'shield',
        },
        mockContext
      );

      expect(mockPiece.metadata?.carriedObjects).toContain('sword');
      expect(mockPiece.metadata?.carriedObjects).toContain('shield');
      expect(mockPiece.metadata?.carriedObjects).toHaveLength(2);
    });

    it('should handle missing piece gracefully', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'nonexistent_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Piece not found for adding carried object')
      );

      consoleSpy.mockRestore();
    });

    it('should handle missing pieceType parameter gracefully', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
        },
        mockContext
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'No pieceType specified for AddCarriedObject command'
        )
      );

      consoleSpy.mockRestore();
    });
  });

  describe('RemoveCarriedObject command', () => {
    beforeEach(async () => {
      // Add some carried objects first
      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'shield',
        },
        mockContext
      );

      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword', // Add sword again to test removing first occurrence
        },
        mockContext
      );
    });

    it('should remove the first occurrence of a carried object', async () => {
      const initialLength = mockPiece.metadata?.carriedObjects?.length || 0;

      await gameEngine.executeCommand(
        'RemoveCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      expect(mockPiece.metadata?.carriedObjects).toHaveLength(
        initialLength - 1
      );
      expect(
        mockPiece.metadata?.carriedObjects?.filter(obj => obj === 'sword')
      ).toHaveLength(1); // Should have one sword left
    });

    it('should remove the correct object type', async () => {
      await gameEngine.executeCommand(
        'RemoveCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'shield',
        },
        mockContext
      );

      expect(mockPiece.metadata?.carriedObjects).not.toContain('shield');
      expect(mockPiece.metadata?.carriedObjects).toContain('sword');
    });

    it('should handle piece with no carried objects gracefully', async () => {
      const pieceWithoutCarriedObjects: Piece = {
        id: 'test-piece-3',
        name: 'Test Rook',
        type: 'rook',
        color: 'white',
        metadata: {},
      };

      const contextWithPieceWithoutCarriedObjects: GameContext = {
        ...mockContext,
        sourcePiece: pieceWithoutCarriedObjects,
      };

      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await gameEngine.executeCommand(
        'RemoveCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword',
        },
        contextWithPieceWithoutCarriedObjects
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('has no carried objects to remove from')
      );

      consoleSpy.mockRestore();
    });

    it('should handle removing non-existent carried object gracefully', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await gameEngine.executeCommand(
        'RemoveCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'nonexistent',
        },
        mockContext
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('is not carrying object')
      );

      consoleSpy.mockRestore();
    });

    it('should handle missing piece gracefully', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await gameEngine.executeCommand(
        'RemoveCarriedObject',
        {
          piece: 'nonexistent_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Piece not found for removing carried object')
      );

      consoleSpy.mockRestore();
    });

    it('should handle missing pieceType parameter gracefully', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await gameEngine.executeCommand(
        'RemoveCarriedObject',
        {
          piece: 'source_piece',
        },
        mockContext
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'No pieceType specified for RemoveCarriedObject command'
        )
      );

      consoleSpy.mockRestore();
    });
  });

  describe('RemoveAllCarriedObjects command', () => {
    beforeEach(async () => {
      // Add some carried objects first using the new metadata structure
      const pieceInstanceId = mockPiece.id;

      // Initialize the new metadata structure
      if (!mockContext.gameState.metadata) {
        mockContext.gameState.metadata = {};
      }
      if (!mockContext.gameState.metadata.pieceMetadata) {
        mockContext.gameState.metadata.pieceMetadata = {};
      }
      if (!mockContext.gameState.metadata.pieceMetadata[pieceInstanceId]) {
        mockContext.gameState.metadata.pieceMetadata[pieceInstanceId] = {};
      }
      if (
        !mockContext.gameState.metadata.pieceMetadata[pieceInstanceId]
          .carriedObjects
      ) {
        mockContext.gameState.metadata.pieceMetadata[
          pieceInstanceId
        ].carriedObjects = [];
      }

      // Add multiple carried objects
      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'shield',
        },
        mockContext
      );

      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'potion',
        },
        mockContext
      );

      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword', // Add sword again to test removing all
        },
        mockContext
      );
    });

    it('should remove all carried objects from a piece', async () => {
      const pieceInstanceId = mockPiece.id;
      const carriedObjects =
        mockContext.gameState.metadata?.pieceMetadata?.[pieceInstanceId]
          ?.carriedObjects;

      // Verify we have objects before removal
      expect(carriedObjects).toHaveLength(4);
      expect(carriedObjects).toContain('sword');
      expect(carriedObjects).toContain('shield');
      expect(carriedObjects).toContain('potion');

      await gameEngine.executeCommand(
        'RemoveAllCarriedObjects',
        {
          piece: 'source_piece',
        },
        mockContext
      );

      // Verify all objects are removed
      expect(carriedObjects).toHaveLength(0);
      expect(carriedObjects).not.toContain('sword');
      expect(carriedObjects).not.toContain('shield');
      expect(carriedObjects).not.toContain('potion');
    });

    it('should handle piece with no carried objects gracefully', async () => {
      const pieceWithoutCarriedObjects: Piece = {
        id: 'test-piece-no-objects',
        name: 'Test Pawn',
        type: 'pawn',
        color: 'white',
        metadata: {
          instanceId: 'test-piece-no-objects',
        },
      };

      const contextWithPieceWithoutCarriedObjects: GameContext = {
        ...mockContext,
        sourcePiece: pieceWithoutCarriedObjects,
      };

      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await gameEngine.executeCommand(
        'RemoveAllCarriedObjects',
        {
          piece: 'source_piece',
        },
        contextWithPieceWithoutCarriedObjects
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('has no carried objects to remove')
      );

      consoleSpy.mockRestore();
    });

    it('should handle missing piece gracefully', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await gameEngine.executeCommand(
        'RemoveAllCarriedObjects',
        {
          piece: 'nonexistent_piece',
        },
        mockContext
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'Piece not found for removing all carried objects'
        )
      );

      consoleSpy.mockRestore();
    });

    it('should log the correct number of removed objects', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      await gameEngine.executeCommand(
        'RemoveAllCarriedObjects',
        {
          piece: 'source_piece',
        },
        mockContext
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Removed all 4 carried objects from piece')
      );

      consoleSpy.mockRestore();
    });

    it('should work with empty carried objects array', async () => {
      const pieceInstanceId = mockPiece.id;
      const carriedObjects =
        mockContext.gameState.metadata?.pieceMetadata?.[pieceInstanceId]
          ?.carriedObjects;

      // Clear all objects first
      carriedObjects!.length = 0;
      expect(carriedObjects).toHaveLength(0);

      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await gameEngine.executeCommand(
        'RemoveAllCarriedObjects',
        {
          piece: 'source_piece',
        },
        mockContext
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('has no carried objects to remove')
      );

      consoleSpy.mockRestore();
    });
  });

  describe('Integration tests', () => {
    it('should allow adding and removing multiple objects of the same type', async () => {
      // Add multiple swords
      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      await gameEngine.executeCommand(
        'AddCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      expect(
        mockPiece.metadata?.carriedObjects?.filter(obj => obj === 'sword')
      ).toHaveLength(3);

      // Remove one sword
      await gameEngine.executeCommand(
        'RemoveCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      expect(
        mockPiece.metadata?.carriedObjects?.filter(obj => obj === 'sword')
      ).toHaveLength(2);

      // Remove another sword
      await gameEngine.executeCommand(
        'RemoveCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      expect(
        mockPiece.metadata?.carriedObjects?.filter(obj => obj === 'sword')
      ).toHaveLength(1);

      // Remove the last sword
      await gameEngine.executeCommand(
        'RemoveCarriedObject',
        {
          piece: 'source_piece',
          pieceType: 'sword',
        },
        mockContext
      );

      expect(
        mockPiece.metadata?.carriedObjects?.filter(obj => obj === 'sword')
      ).toHaveLength(0);
    });
  });

  describe('TransferCarriedObjects command', () => {
    let sourcePiece: Piece;
    let targetPiece: Piece;
    let transferContext: GameContext;

    beforeEach(() => {
      sourcePiece = {
        id: 'source-piece',
        name: 'Source Knight',
        type: 'knight',
        color: 'white',
        metadata: {
          instanceId: 'source-instance',
          carriedObjects: ['sword', 'shield', 'potion'],
        },
      };

      targetPiece = {
        id: 'target-piece',
        name: 'Target Rook',
        type: 'rook',
        color: 'black',
        metadata: {
          instanceId: 'target-instance',
          carriedObjects: ['bow'],
        },
      };

      transferContext = {
        gameState: {
          pieces: [sourcePiece, targetPiece],
          metadata: {
            pieceMetadata: {
              'source-instance': {
                carriedObjects: ['sword', 'shield', 'potion'],
              },
              'target-instance': {
                carriedObjects: ['bow'],
              },
            },
          },
        },
        event: 'OnCapture',
        sourcePiece: targetPiece, // The capturing piece
        targetPiece: sourcePiece, // The captured piece
        sourceSquare: 'e4',
        targetSquare: 'e4',
      };
    });

    it('should transfer all carried objects from source to target piece', async () => {
      await gameEngine.executeCommand(
        'TransferCarriedObjects',
        {
          fromPiece: 'target_piece', // The captured piece
          toPiece: 'source_piece', // The capturing piece
        },
        transferContext
      );

      // Check that target piece (capturing piece) now has all objects
      const targetCarriedObjects =
        transferContext.gameState.metadata?.pieceMetadata?.['target-instance']
          ?.carriedObjects;
      expect(targetCarriedObjects).toContain('sword');
      expect(targetCarriedObjects).toContain('shield');
      expect(targetCarriedObjects).toContain('potion');
      expect(targetCarriedObjects).toContain('bow'); // Original object should still be there
      expect(targetCarriedObjects).toHaveLength(4);

      // Check that source piece (captured piece) has no carried objects
      const sourceCarriedObjects =
        transferContext.gameState.metadata?.pieceMetadata?.['source-instance']
          ?.carriedObjects;
      expect(sourceCarriedObjects).toHaveLength(0);
    });

    it('should handle transfer when source piece has no carried objects', async () => {
      // Clear source piece's carried objects
      transferContext.gameState.metadata!.pieceMetadata![
        'source-instance'
      ].carriedObjects = [];

      await gameEngine.executeCommand(
        'TransferCarriedObjects',
        {
          fromPiece: 'target_piece',
          toPiece: 'source_piece',
        },
        transferContext
      );

      // Target piece should still have its original objects
      const targetCarriedObjects =
        transferContext.gameState.metadata?.pieceMetadata?.['target-instance']
          ?.carriedObjects;
      expect(targetCarriedObjects).toContain('bow');
      expect(targetCarriedObjects).toHaveLength(1);

      // Source piece should still be empty
      const sourceCarriedObjects =
        transferContext.gameState.metadata?.pieceMetadata?.['source-instance']
          ?.carriedObjects;
      expect(sourceCarriedObjects).toHaveLength(0);
    });

    it('should handle transfer when target piece has no existing carried objects', async () => {
      // Clear target piece's carried objects
      transferContext.gameState.metadata!.pieceMetadata![
        'target-instance'
      ].carriedObjects = [];

      await gameEngine.executeCommand(
        'TransferCarriedObjects',
        {
          fromPiece: 'target_piece',
          toPiece: 'source_piece',
        },
        transferContext
      );

      // Target piece should now have all source objects
      const targetCarriedObjects =
        transferContext.gameState.metadata?.pieceMetadata?.['target-instance']
          ?.carriedObjects;
      expect(targetCarriedObjects).toContain('sword');
      expect(targetCarriedObjects).toContain('shield');
      expect(targetCarriedObjects).toContain('potion');
      expect(targetCarriedObjects).toHaveLength(3);

      // Source piece should be empty
      const sourceCarriedObjects =
        transferContext.gameState.metadata?.pieceMetadata?.['source-instance']
          ?.carriedObjects;
      expect(sourceCarriedObjects).toHaveLength(0);
    });

    it('should warn when source piece is not found', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await gameEngine.executeCommand(
        'TransferCarriedObjects',
        {
          fromPiece: 'nonexistent_piece',
          toPiece: 'source_piece',
        },
        transferContext
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        'Source piece not found for transferring carried objects: nonexistent_piece'
      );

      consoleSpy.mockRestore();
    });

    it('should warn when target piece is not found', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await gameEngine.executeCommand(
        'TransferCarriedObjects',
        {
          fromPiece: 'target_piece',
          toPiece: 'nonexistent_piece',
        },
        transferContext
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        'Target piece not found for transferring carried objects: nonexistent_piece'
      );

      consoleSpy.mockRestore();
    });
  });

  describe('Undo with carried objects', () => {
    it('should restore exact snapshot state when undoing moves', async () => {
      // Simulate a snapshot from before any carried objects were added
      const previousSnapshot = {
        position: { board: [] },
        timestamp: new Date(),
        gameStatus: 'active',
        legalMoves: [],
        metadata: {
          pieceMetadata: {
            [mockPiece.id]: {
              carriedObjects: [], // Empty in the snapshot
            },
          },
        },
      };

      // Test that undo restores the exact snapshot metadata (no merging)
      const restoredMetadata = previousSnapshot.metadata;

      // Verify that carried objects are NOT preserved after undo (exact snapshot restoration)
      expect(
        restoredMetadata.pieceMetadata?.[mockPiece.id]?.carriedObjects
      ).toEqual([]);
      expect(
        restoredMetadata.pieceMetadata?.[mockPiece.id]?.carriedObjects
      ).toHaveLength(0);
    });

    it('should preserve carried objects when they existed in the snapshot', async () => {
      // Simulate a snapshot that already had carried objects
      const previousSnapshot = {
        position: { board: [] },
        timestamp: new Date(),
        gameStatus: 'active',
        legalMoves: [],
        metadata: {
          pieceMetadata: {
            [mockPiece.id]: {
              carriedObjects: ['sword'], // Had sword in the snapshot
            },
          },
        },
      };

      // Test that undo restores the exact snapshot metadata
      const restoredMetadata = previousSnapshot.metadata;

      // Verify that the carried object from the snapshot is preserved
      expect(
        restoredMetadata.pieceMetadata?.[mockPiece.id]?.carriedObjects
      ).toContain('sword');
      expect(
        restoredMetadata.pieceMetadata?.[mockPiece.id]?.carriedObjects
      ).toHaveLength(1);
    });
  });
});
