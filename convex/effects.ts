import { v } from 'convex/values';

import { mutation, query } from './_generated/server';

export const create = mutation({
  args: {
    name: v.string(),
    plan: v.object({
      trigger: v.object({
        event: v.string(),
        when: v.optional(v.any()),
      }),
      steps: v.array(
        v.object({
          op: v.string(),
          params: v.optional(v.any()),
        })
      ),
      priority: v.number(),
    }),
    version: v.number(),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const effectId = await ctx.db.insert('effects', {
      name: args.name,
      plan: args.plan,
      version: args.version,
      metadata: args.metadata,
    });
    return effectId;
  },
});

export const get = query({
  args: { id: v.id('effects') },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const update = mutation({
  args: {
    id: v.id('effects'),
    name: v.optional(v.string()),
    plan: v.optional(
      v.object({
        trigger: v.object({
          event: v.string(),
          when: v.optional(v.any()),
        }),
        steps: v.array(
          v.object({
            op: v.string(),
            params: v.optional(v.any()),
          })
        ),
        priority: v.number(),
      })
    ),
    version: v.optional(v.number()),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);
  },
});

export const remove = mutation({
  args: { id: v.id('effects') },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});

export const list = query({
  args: {
    triggerEvent: v.optional(v.string()),
    version: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let query = ctx.db.query('effects');

    if (args.triggerEvent) {
      query = query.filter(q =>
        q.eq(q.field('plan.trigger.event'), args.triggerEvent)
      );
    }

    if (args.version) {
      query = query.filter(q => q.eq(q.field('version'), args.version));
    }

    return await query.collect();
  },
});

export const getByName = query({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('effects')
      .filter(q => q.eq(q.field('name'), args.name))
      .first();
  },
});

export const getByTriggerEvent = query({
  args: { triggerEvent: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('effects')
      .filter(q => q.eq(q.field('plan.trigger.event'), args.triggerEvent))
      .collect();
  },
});

export const getLatestVersion = query({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const effects = await ctx.db
      .query('effects')
      .filter(q => q.eq(q.field('name'), args.name))
      .collect();

    if (effects.length === 0) {
      return null;
    }

    return effects.reduce((latest, current) =>
      current.version > latest.version ? current : latest
    );
  },
});
