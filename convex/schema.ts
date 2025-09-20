import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  piece_types: defineTable({
    name: v.string(),
    movement: v.object({
      pattern: v.array(v.array(v.number())), // 5x5 grid pattern
      infiniteRays: v.boolean(),
      canJump: v.boolean(),
      firstMove: v.optional(v.array(v.array(v.number()))),
    }),
    art_asset_id: v.optional(v.id('assets')),
    effect_triggers: v.array(v.string()),
    is_king: v.boolean(),
    metadata: v.optional(v.any()),
  }).index('by_name', ['name']),

  boards: defineTable({
    name: v.string(),
    size: v.object({
      rows: v.number(),
      cols: v.number(),
    }),
    layout: v.array(
      v.object({
        square: v.string(), // e.g., "a1"
        piece_type_id: v.id('piece_types'),
        color: v.union(v.literal('white'), v.literal('black')),
        initial_status: v.optional(v.string()),
      })
    ),
    promotion_rules: v.object({}), // Map of pieceTypeId -> pieceTypeId[]
  }).index('by_name', ['name']),

  assets: defineTable({
    url: v.string(),
    thumb_256_url: v.optional(v.string()),
    thumb_128_url: v.optional(v.string()),
    mime: v.optional(v.string()),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    content_hash: v.optional(v.string()),
    metadata: v.optional(v.any()),
  }).index('by_content_hash', ['content_hash']),

  effects: defineTable({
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
  }).index('by_name', ['name']),

  feature_flags: defineTable({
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
  })
    .index('by_key', ['key'])
    .index('by_environment', ['environment'])
    .index('by_enabled', ['enabled']),
});
