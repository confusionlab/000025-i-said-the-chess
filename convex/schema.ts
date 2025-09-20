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
  })
    .index('by_name', ['name'])
    .index('by_is_king', ['is_king'])
    .index('by_updated_at', ['_creationTime']),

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
    metadata: v.optional(v.any()),
  })
    .index('by_name', ['name'])
    .index('by_size', ['size.rows', 'size.cols'])
    .index('by_updated_at', ['_creationTime']),

  assets: defineTable({
    url: v.string(),
    thumb_256_url: v.optional(v.string()),
    thumb_128_url: v.optional(v.string()),
    mime: v.optional(v.string()),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    content_hash: v.optional(v.string()),
    metadata: v.optional(v.any()),
  })
    .index('by_content_hash', ['content_hash'])
    .index('by_mime', ['mime'])
    .index('by_updated_at', ['_creationTime']),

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
    metadata: v.optional(v.any()),
  })
    .index('by_name', ['name'])
    .index('by_version', ['version'])
    .index('by_trigger_event', ['plan.trigger.event'])
    .index('by_updated_at', ['_creationTime']),

  game_states: defineTable({
    board_id: v.id('boards'),
    position: v.string(), // FEN-like position string
    current_turn: v.union(v.literal('white'), v.literal('black')),
    move_number: v.number(),
    move_history: v.array(v.string()), // Array of move strings
    captured_pieces: v.array(
      v.object({
        piece_type_id: v.id('piece_types'),
        color: v.union(v.literal('white'), v.literal('black')),
        captured_at_move: v.number(),
      })
    ),
    game_status: v.union(
      v.literal('active'),
      v.literal('checkmate'),
      v.literal('stalemate'),
      v.literal('draw'),
      v.literal('resigned')
    ),
    metadata: v.optional(v.any()),
  })
    .index('by_board_id', ['board_id'])
    .index('by_game_status', ['game_status'])
    .index('by_updated_at', ['_creationTime']),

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
