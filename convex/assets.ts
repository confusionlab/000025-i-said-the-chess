import { v } from 'convex/values';

import { mutation, query } from './_generated/server';

export const create = mutation({
  args: {
    url: v.string(),
    thumb256Url: v.optional(v.string()),
    thumb128Url: v.optional(v.string()),
    mime: v.optional(v.string()),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    contentHash: v.optional(v.string()),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const assetId = await ctx.db.insert('assets', {
      url: args.url,
      thumb_256_url: args.thumb256Url,
      thumb_128_url: args.thumb128Url,
      mime: args.mime,
      width: args.width,
      height: args.height,
      content_hash: args.contentHash,
      metadata: args.metadata,
    });
    return assetId;
  },
});

export const get = query({
  args: { id: v.id('assets') },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const update = mutation({
  args: {
    id: v.id('assets'),
    url: v.optional(v.string()),
    thumb256Url: v.optional(v.string()),
    thumb128Url: v.optional(v.string()),
    mime: v.optional(v.string()),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    contentHash: v.optional(v.string()),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);
  },
});

export const remove = mutation({
  args: { id: v.id('assets') },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});

export const list = query({
  args: {
    mime: v.optional(v.string()),
    contentHash: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let query = ctx.db.query('assets');

    if (args.mime) {
      query = query.filter(q => q.eq(q.field('mime'), args.mime));
    }

    if (args.contentHash) {
      query = query.filter(q =>
        q.eq(q.field('content_hash'), args.contentHash)
      );
    }

    return await query.collect();
  },
});

export const getByContentHash = query({
  args: { contentHash: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('assets')
      .filter(q => q.eq(q.field('content_hash'), args.contentHash))
      .first();
  },
});

export const getByMime = query({
  args: { mime: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('assets')
      .filter(q => q.eq(q.field('mime'), args.mime))
      .collect();
  },
});
