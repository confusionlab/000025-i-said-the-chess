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
    const piece = await ctx.db.get(args.id);
    console.log('🔍 [CONVEX API] Retrieved piece:', piece);
    console.log('🔍 [CONVEX API] Piece metadata:', piece?.metadata);
    return piece;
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
      baseMovement: v.object({
        pattern: v.array(v.array(v.number())),
        infiniteRays: v.array(v.boolean()), // 8-element array for each direction
        canJump: v.boolean(),
      }),
      specialFirstMovement: v.optional(
        v.object({
          pattern: v.array(v.array(v.number())),
          infiniteRays: v.array(v.boolean()),
          canJump: v.boolean(),
        })
      ),
      specialCaptureMovement: v.optional(
        v.object({
          pattern: v.array(v.array(v.number())),
          infiniteRays: v.array(v.boolean()),
          canJump: v.boolean(),
        })
      ),
    }),
    art_asset_id: v.optional(v.id('assets')),
    effects: v.optional(
      v.array(
        v.object({
          id: v.string(),
          name: v.string(),
          trigger: v.object({
            event: v.string(),
            condition: v.optional(v.any()),
          }),
          commands: v.array(
            v.object({
              command: v.string(),
              params: v.optional(v.any()),
            })
          ),
          priority: v.optional(v.number()),
        })
      )
    ),
    is_king: v.boolean(),
    is_object_piece: v.boolean(),
    can_promote: v.optional(v.boolean()),
    promotion_options: v.optional(v.array(v.id('piece_types'))),
    tags: v.optional(v.array(v.string())),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    console.log('🔍 [CONVEX API] Creating piece with args:', args);
    console.log('🔍 [CONVEX API] Metadata being saved:', args.metadata);
    return await ctx.db.insert('piece_types', args);
  },
});

export const update = mutation({
  args: {
    id: v.id('piece_types'),
    name: v.optional(v.string()),
    movement: v.optional(
      v.object({
        baseMovement: v.object({
          pattern: v.array(v.array(v.number())),
          infiniteRays: v.array(v.boolean()), // 8-element array for each direction
          canJump: v.boolean(),
        }),
        specialFirstMovement: v.optional(
          v.object({
            pattern: v.array(v.array(v.number())),
            infiniteRays: v.array(v.boolean()),
            canJump: v.boolean(),
          })
        ),
        specialCaptureMovement: v.optional(
          v.object({
            pattern: v.array(v.array(v.number())),
            infiniteRays: v.array(v.boolean()),
            canJump: v.boolean(),
          })
        ),
      })
    ),
    art_asset_id: v.optional(v.id('assets')),
    effects: v.optional(
      v.array(
        v.object({
          id: v.string(),
          name: v.string(),
          trigger: v.object({
            event: v.string(),
            condition: v.optional(v.any()),
          }),
          commands: v.array(
            v.object({
              command: v.string(),
              params: v.optional(v.any()),
            })
          ),
          priority: v.optional(v.number()),
        })
      )
    ),
    is_king: v.optional(v.boolean()),
    is_object_piece: v.optional(v.boolean()),
    can_promote: v.optional(v.boolean()),
    promotion_options: v.optional(v.array(v.id('piece_types'))),
    tags: v.optional(v.array(v.string())),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    console.log('🔍 [CONVEX API] Updating piece with args:', args);
    console.log('🔍 [CONVEX API] Metadata being saved:', updates.metadata);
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
      effects: originalPiece.effects,
      is_king: originalPiece.is_king,
      is_object_piece: originalPiece.is_object_piece,
      can_promote: originalPiece.can_promote,
      promotion_options: originalPiece.promotion_options,
      tags: originalPiece.tags,
      metadata: originalPiece.metadata,
    };

    return await ctx.db.insert('piece_types', duplicatedPiece);
  },
});

export const getAllTags = query({
  args: {},
  handler: async ctx => {
    const pieces = await ctx.db.query('piece_types').collect();
    const allTags = pieces
      .flatMap(piece => piece.tags || [])
      .filter((tag, index, array) => array.indexOf(tag) === index) // Remove duplicates
      .sort();
    return allTags;
  },
});
