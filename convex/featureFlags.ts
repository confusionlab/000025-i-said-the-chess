import { v } from 'convex/values';

import { mutation, query } from './_generated/server';

export const list = query({
  args: {
    environment: v.optional(
      v.union(
        v.literal('development'),
        v.literal('staging'),
        v.literal('production')
      )
    ),
  },
  handler: async (ctx, args) => {
    if (args.environment) {
      return await ctx.db
        .query('feature_flags')
        .withIndex('by_environment', q => q.eq('environment', args.environment))
        .collect();
    }
    return await ctx.db.query('feature_flags').collect();
  },
});

export const get = query({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('feature_flags')
      .withIndex('by_key', q => q.eq('key', args.key))
      .first();
  },
});

export const isEnabled = query({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const flag = await ctx.db
      .query('feature_flags')
      .withIndex('by_key', q => q.eq('key', args.key))
      .first();
    return flag?.enabled ?? false;
  },
});

export const create = mutation({
  args: {
    key: v.string(),
    enabled: v.boolean(),
    description: v.optional(v.string()),
    environment: v.optional(
      v.union(
        v.literal('development'),
        v.literal('staging'),
        v.literal('production')
      )
    ),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    // Check if flag already exists
    const existing = await ctx.db
      .query('feature_flags')
      .withIndex('by_key', q => q.eq('key', args.key))
      .first();

    if (existing) {
      throw new Error(`Feature flag '${args.key}' already exists`);
    }

    return await ctx.db.insert('feature_flags', args);
  },
});

export const update = mutation({
  args: {
    key: v.string(),
    enabled: v.optional(v.boolean()),
    description: v.optional(v.string()),
    environment: v.optional(
      v.union(
        v.literal('development'),
        v.literal('staging'),
        v.literal('production')
      )
    ),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const { key, ...updates } = args;
    const flag = await ctx.db
      .query('feature_flags')
      .withIndex('by_key', q => q.eq('key', key))
      .first();

    if (!flag) {
      throw new Error(`Feature flag '${key}' not found`);
    }

    return await ctx.db.patch(flag._id, updates);
  },
});

export const toggle = mutation({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const flag = await ctx.db
      .query('feature_flags')
      .withIndex('by_key', q => q.eq('key', args.key))
      .first();

    if (!flag) {
      throw new Error(`Feature flag '${args.key}' not found`);
    }

    return await ctx.db.patch(flag._id, { enabled: !flag.enabled });
  },
});

export const remove = mutation({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const flag = await ctx.db
      .query('feature_flags')
      .withIndex('by_key', q => q.eq('key', args.key))
      .first();

    if (!flag) {
      throw new Error(`Feature flag '${args.key}' not found`);
    }

    return await ctx.db.delete(flag._id);
  },
});
