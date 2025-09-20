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
      infiniteRays: v.boolean(),
      canJump: v.boolean(),
      firstMove: v.optional(v.array(v.array(v.number()))),
    }),
    art_asset_id: v.optional(v.id('assets')),
    effect_triggers: v.array(v.string()),
    is_king: v.boolean(),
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
        infiniteRays: v.boolean(),
        canJump: v.boolean(),
        firstMove: v.optional(v.array(v.array(v.number()))),
      })
    ),
    art_asset_id: v.optional(v.id('assets')),
    effect_triggers: v.optional(v.array(v.string())),
    is_king: v.optional(v.boolean()),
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
