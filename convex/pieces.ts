import { v } from 'convex/values';

import { mutation, query } from './_generated/server';

export const list = query({
  args: {},
  handler: async ctx => {
    return await ctx.db.query('piece_types').collect();
  },
});

export const get = query({
  args: { id: v.id('piece_types') },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const listByIds = query({
  args: { ids: v.array(v.id('piece_types')) },
  handler: async (ctx, args) => {
    const results = await Promise.all(args.ids.map(id => ctx.db.get(id)));
    // Filter out any nulls (nonexistent IDs)
    return results.filter((p): p is NonNullable<typeof p> => !!p);
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    movement: v.object({
      pattern: v.array(v.array(v.number())),
      infiniteRays: v.array(v.boolean()), // 8-element array for each direction
      canJump: v.boolean(),
      firstMove: v.optional(
        v.object({
          pattern: v.array(v.array(v.number())),
          infiniteRays: v.array(v.boolean()),
          canJump: v.boolean(),
        })
      ),
      captureMove: v.optional(
        v.object({
          pattern: v.array(v.array(v.number())),
          infiniteRays: v.array(v.boolean()),
          canJump: v.boolean(),
        })
      ),
    }),
    art_asset_id: v.optional(v.id('assets')),
    effect_triggers: v.array(v.string()),
    is_king: v.boolean(),
    can_promote: v.optional(v.boolean()),
    promotion_options: v.optional(v.array(v.id('piece_types'))),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert('piece_types', args);
  },
});

export const update = mutation({
  args: {
    id: v.id('piece_types'),
    name: v.optional(v.string()),
    movement: v.optional(
      v.object({
        pattern: v.array(v.array(v.number())),
        infiniteRays: v.array(v.boolean()), // 8-element array for each direction
        canJump: v.boolean(),
        firstMove: v.optional(
          v.object({
            pattern: v.array(v.array(v.number())),
            infiniteRays: v.array(v.boolean()),
            canJump: v.boolean(),
          })
        ),
        captureMove: v.optional(
          v.object({
            pattern: v.array(v.array(v.number())),
            infiniteRays: v.array(v.boolean()),
            canJump: v.boolean(),
          })
        ),
      })
    ),
    art_asset_id: v.optional(v.id('assets')),
    effect_triggers: v.optional(v.array(v.string())),
    is_king: v.optional(v.boolean()),
    can_promote: v.optional(v.boolean()),
    promotion_options: v.optional(v.array(v.id('piece_types'))),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    return await ctx.db.patch(id, updates);
  },
});

export const remove = mutation({
  args: { id: v.id('piece_types') },
  handler: async (ctx, args) => {
    return await ctx.db.delete(args.id);
  },
});

export const duplicate = mutation({
  args: { id: v.id('piece_types') },
  handler: async (ctx, args) => {
    const originalPiece = await ctx.db.get(args.id);
    if (!originalPiece) {
      throw new Error('Piece not found');
    }

    // Create a copy with a new name
    const duplicatedPiece = {
      name: `${originalPiece.name} (Copy)`,
      movement: originalPiece.movement,
      art_asset_id: originalPiece.art_asset_id,
      effect_triggers: originalPiece.effect_triggers,
      is_king: originalPiece.is_king,
      can_promote: originalPiece.can_promote,
      promotion_options: originalPiece.promotion_options,
      metadata: originalPiece.metadata,
    };

    return await ctx.db.insert('piece_types', duplicatedPiece);
  },
});

/**
 * Migration function to convert boolean infiniteRays to array format
 * This should be run once to migrate existing pieces
 */
export const migrateInfiniteRays = mutation({
  args: {},
  handler: async ctx => {
    const pieces = await ctx.db.query('piece_types').collect();
    let migratedCount = 0;

    for (const piece of pieces) {
      // Check if this piece has the old boolean format
      if (typeof piece.movement.infiniteRays === 'boolean') {
        const newInfiniteRays = Array(8).fill(piece.movement.infiniteRays);
        await ctx.db.patch(piece._id, {
          movement: {
            ...piece.movement,
            infiniteRays: newInfiniteRays,
          },
        });
        migratedCount++;
      }
    }

    return { migratedCount, totalPieces: pieces.length };
  },
});
