import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
    args: {},
    handler: async (ctx) => {
        return await ctx.db.query("boards").collect();
    },
});

export const get = query({
    args: { id: v.id("boards") },
    handler: async (ctx, args) => {
        return await ctx.db.get(args.id);
    },
});

export const create = mutation({
    args: {
        name: v.string(),
        size: v.object({
            rows: v.number(),
            cols: v.number(),
        }),
        layout: v.array(v.object({
            square: v.string(),
            piece_type_id: v.id("piece_types"),
            color: v.union(v.literal("white"), v.literal("black")),
            initial_status: v.optional(v.string()),
        })),
        promotion_rules: v.object({}),
    },
    handler: async (ctx, args) => {
        return await ctx.db.insert("boards", args);
    },
});

export const update = mutation({
    args: {
        id: v.id("boards"),
        name: v.optional(v.string()),
        size: v.optional(v.object({
            rows: v.number(),
            cols: v.number(),
        })),
        layout: v.optional(v.array(v.object({
            square: v.string(),
            piece_type_id: v.id("piece_types"),
            color: v.union(v.literal("white"), v.literal("black")),
            initial_status: v.optional(v.string()),
        }))),
        promotion_rules: v.optional(v.object({})),
    },
    handler: async (ctx, args) => {
        const { id, ...updates } = args;
        return await ctx.db.patch(id, updates);
    },
});

export const remove = mutation({
    args: { id: v.id("boards") },
    handler: async (ctx, args) => {
        return await ctx.db.delete(args.id);
    },
});
