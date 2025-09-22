import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

/**
 * Migration to convert old firstMove and captureMove format to new structure
 * Run this once after updating the schema
 */
export const migratePieceMovementPatterns = mutation({
  args: {},
  handler: async ctx => {
    const pieces = await ctx.db.query('piece_types').collect();
    let migratedCount = 0;

    for (const piece of pieces) {
      const movement = piece.movement;
      let needsUpdate = false;
      const updatedMovement = { ...movement };

      // Migrate firstMove if it exists and is in old format
      if (movement.firstMove && Array.isArray(movement.firstMove)) {
        updatedMovement.firstMove = {
          pattern: movement.firstMove,
          infiniteRays: Array(8).fill(false),
          canJump: false,
        };
        needsUpdate = true;
      }

      // Migrate captureMove if it exists and is in old format
      if (movement.captureMove && Array.isArray(movement.captureMove)) {
        updatedMovement.captureMove = {
          pattern: movement.captureMove,
          infiniteRays: Array(8).fill(false),
          canJump: false,
        };
        needsUpdate = true;
      }

      if (needsUpdate) {
        await ctx.db.patch(piece._id, {
          movement: updatedMovement,
        });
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
 * Check migration status - see how many pieces need migration
 */
export const checkMigrationStatus = query({
  args: {},
  handler: async ctx => {
    const pieces = await ctx.db.query('piece_types').collect();
    let needsMigration = 0;
    let alreadyMigrated = 0;

    for (const piece of pieces) {
      const movement = piece.movement;
      const hasOldFirstMove =
        movement.firstMove && Array.isArray(movement.firstMove);
      const hasOldCaptureMove =
        movement.captureMove && Array.isArray(movement.captureMove);

      if (hasOldFirstMove || hasOldCaptureMove) {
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
