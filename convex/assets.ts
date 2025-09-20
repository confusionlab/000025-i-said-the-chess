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
    originalName: v.optional(v.string()),
    fileSize: v.optional(v.number()),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    // Check for existing asset with same content hash (deduplication)
    if (args.contentHash) {
      const existingAsset = await ctx.db
        .query('assets')
        .filter(q => q.eq(q.field('content_hash'), args.contentHash))
        .first();

      if (existingAsset) {
        return existingAsset._id;
      }
    }

    const assetId = await ctx.db.insert('assets', {
      url: args.url,
      thumb_256_url: args.thumb256Url,
      thumb_128_url: args.thumb128Url,
      mime: args.mime,
      width: args.width,
      height: args.height,
      content_hash: args.contentHash,
      original_name: args.originalName,
      file_size: args.fileSize,
      metadata: args.metadata,
    });
    return assetId;
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async ctx => {
    return await ctx.storage.generateUploadUrl();
  },
});

export const saveStorageId = mutation({
  args: {
    storageId: v.id('_storage'),
    thumb256StorageId: v.optional(v.id('_storage')),
    thumb128StorageId: v.optional(v.id('_storage')),
    mime: v.optional(v.string()),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    contentHash: v.optional(v.string()),
    originalName: v.optional(v.string()),
    fileSize: v.optional(v.number()),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    // Check for existing asset with same content hash (deduplication)
    if (args.contentHash) {
      const existingAsset = await ctx.db
        .query('assets')
        .filter(q => q.eq(q.field('content_hash'), args.contentHash))
        .first();

      if (existingAsset) {
        return existingAsset._id;
      }
    }

    // Get URLs for the stored files
    const url = await ctx.storage.getUrl(args.storageId);
    const thumb256Url = args.thumb256StorageId
      ? await ctx.storage.getUrl(args.thumb256StorageId)
      : undefined;
    const thumb128Url = args.thumb128StorageId
      ? await ctx.storage.getUrl(args.thumb128StorageId)
      : undefined;

    if (!url) {
      throw new Error('Failed to get URL for uploaded file');
    }

    const assetId = await ctx.db.insert('assets', {
      url: url,
      thumb_256_url: thumb256Url || undefined,
      thumb_128_url: thumb128Url || undefined,
      mime: args.mime,
      width: args.width,
      height: args.height,
      content_hash: args.contentHash,
      original_name: args.originalName,
      file_size: args.fileSize,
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
    originalName: v.optional(v.string()),
    fileSize: v.optional(v.number()),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    const updateData: any = {};

    if (updates.url !== undefined) updateData.url = updates.url;
    if (updates.thumb256Url !== undefined)
      updateData.thumb_256_url = updates.thumb256Url;
    if (updates.thumb128Url !== undefined)
      updateData.thumb_128_url = updates.thumb128Url;
    if (updates.mime !== undefined) updateData.mime = updates.mime;
    if (updates.width !== undefined) updateData.width = updates.width;
    if (updates.height !== undefined) updateData.height = updates.height;
    if (updates.contentHash !== undefined)
      updateData.content_hash = updates.contentHash;
    if (updates.originalName !== undefined)
      updateData.original_name = updates.originalName;
    if (updates.fileSize !== undefined) updateData.file_size = updates.fileSize;
    if (updates.metadata !== undefined) updateData.metadata = updates.metadata;

    await ctx.db.patch(id, updateData);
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

export const getByFileSize = query({
  args: {
    minSize: v.optional(v.number()),
    maxSize: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let query = ctx.db.query('assets');

    if (args.minSize !== undefined) {
      query = query.filter(q => q.gte(q.field('file_size'), args.minSize!));
    }

    if (args.maxSize !== undefined) {
      query = query.filter(q => q.lte(q.field('file_size'), args.maxSize!));
    }

    return await query.collect();
  },
});

export const getDuplicates = query({
  args: {},
  handler: async ctx => {
    const assets = await ctx.db.query('assets').collect();
    const hashMap = new Map<string, any[]>();

    // Group by content hash
    assets.forEach(asset => {
      if (asset.content_hash) {
        if (!hashMap.has(asset.content_hash)) {
          hashMap.set(asset.content_hash, []);
        }
        hashMap.get(asset.content_hash)!.push(asset);
      }
    });

    // Return only groups with duplicates
    const duplicates: any[] = [];
    hashMap.forEach((group, hash) => {
      if (group.length > 1) {
        duplicates.push({
          contentHash: hash,
          assets: group,
          count: group.length,
        });
      }
    });

    return duplicates;
  },
});

export const cleanupDuplicates = mutation({
  args: { contentHash: v.string() },
  handler: async (ctx, args) => {
    const duplicates = await ctx.db
      .query('assets')
      .filter(q => q.eq(q.field('content_hash'), args.contentHash))
      .collect();

    if (duplicates.length <= 1) {
      return { removed: 0 };
    }

    // Keep the first one, remove the rest
    const toKeep = duplicates[0];
    const toRemove = duplicates.slice(1);

    if (!toKeep) {
      return { removed: 0 };
    }

    for (const asset of toRemove) {
      await ctx.db.delete(asset._id);
    }

    return {
      removed: toRemove.length,
      kept: toKeep._id,
    };
  },
});
