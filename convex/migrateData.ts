import { mutation, query } from './_generated/server';

/**
 * Step 1: Migrate existing data to store per-pattern properties in metadata
 * This works with the current schema and prepares data for the new structure
 */
export const migrateToNewFormat = mutation({
  args: {},
  handler: async (ctx) => {
    const pieces = await ctx.db.query('piece_types').collect();
    let migratedCount = 0;

    for (const piece of pieces) {
      const movement = piece.movement;
      let needsUpdate = false;
      const updates: any = {};

      // Check if this piece needs migration
      const hasFirstMove = movement.firstMove && Array.isArray(movement.firstMove);
      const hasCaptureMove = movement.captureMove && Array.isArray(movement.captureMove);
      
      if (hasFirstMove || hasCaptureMove) {
        // Store per-pattern properties in metadata
        const metadata = piece.metadata || {};
        
        if (hasFirstMove) {
          metadata.firstMoveCanJump = false; // Default values
          metadata.firstMoveInfiniteRays = Array(8).fill(false);
        }
        
        if (hasCaptureMove) {
          metadata.captureMoveCanJump = false; // Default values
          metadata.captureMoveInfiniteRays = Array(8).fill(false);
        }
        
        updates.metadata = metadata;
        needsUpdate = true;
      }

      if (needsUpdate) {
        await ctx.db.patch(piece._id, updates);
        migratedCount++;
        console.log(`Migrated piece: ${piece.name}`);
      }
    }

    return {
      success: true,
      migratedCount,
      totalPieces: pieces.length,
    };
  },
});

/**
 * Check migration status
 */
export const checkMigrationStatus = query({
  args: {},
  handler: async (ctx) => {
    const pieces = await ctx.db.query('piece_types').collect();
    let needsMigration = 0;
    let alreadyMigrated = 0;

    for (const piece of pieces) {
      const movement = piece.movement;
      const hasFirstMove = movement.firstMove && Array.isArray(movement.firstMove);
      const hasCaptureMove = movement.captureMove && Array.isArray(movement.captureMove);
      
      const hasMetadata = piece.metadata && (
        piece.metadata.firstMoveCanJump !== undefined ||
        piece.metadata.captureMoveCanJump !== undefined
      );

      if ((hasFirstMove || hasCaptureMove) && !hasMetadata) {
        needsMigration++;
      } else {
        alreadyMigrated++;
      }
    }

    return {
      totalPieces: pieces.length,
      needsMigration,
      alreadyMigrated,
    };
  },
});
