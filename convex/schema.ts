import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
    piece_types: defineTable({
        name: v.string(),
        movement: v.object({
            pattern: v.array(v.array(v.number())), // 5x5 grid pattern
            infiniteRays: v.boolean(),
            canJump: v.boolean(),
            firstMove: v.optional(v.array(v.array(v.number()))),
        }),
        art_asset_id: v.optional(v.id("assets")),
        effect_triggers: v.array(v.string()),
        is_king: v.boolean(),
        metadata: v.optional(v.any()),
    })
        .index("by_name", ["name"])
        .index("by_updated_at", ["_creationTime"]),

    boards: defineTable({
        name: v.string(),
        size: v.object({
            rows: v.number(),
            cols: v.number(),
        }),
        layout: v.array(v.object({
            square: v.string(), // e.g., "a1"
            piece_type_id: v.id("piece_types"),
            color: v.union(v.literal("white"), v.literal("black")),
            initial_status: v.optional(v.string()),
        })),
        promotion_rules: v.object({}), // Map of pieceTypeId -> pieceTypeId[]
    })
        .index("by_name", ["name"])
        .index("by_updated_at", ["_creationTime"]),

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
        .index("by_content_hash", ["content_hash"])
        .index("by_updated_at", ["_creationTime"]),

    effects: defineTable({
        name: v.string(),
        plan: v.object({
            trigger: v.object({
                event: v.string(),
                when: v.optional(v.any()),
            }),
            steps: v.array(v.object({
                op: v.string(),
                params: v.optional(v.any()),
            })),
            priority: v.number(),
        }),
        version: v.number(),
    })
        .index("by_name", ["name"])
        .index("by_updated_at", ["_creationTime"]),
});
