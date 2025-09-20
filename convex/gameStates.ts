import { v } from 'convex/values';

import { mutation, query } from './_generated/server';

export const create = mutation({
  args: {
    boardId: v.id('boards'),
    position: v.string(),
    currentTurn: v.union(v.literal('white'), v.literal('black')),
    moveNumber: v.number(),
    moveHistory: v.array(v.string()),
    capturedPieces: v.array(
      v.object({
        piece_type_id: v.id('piece_types'),
        color: v.union(v.literal('white'), v.literal('black')),
        captured_at_move: v.number(),
      })
    ),
    gameStatus: v.union(
      v.literal('active'),
      v.literal('checkmate'),
      v.literal('stalemate'),
      v.literal('draw'),
      v.literal('resigned')
    ),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const gameStateId = await ctx.db.insert('game_states', {
      board_id: args.boardId,
      position: args.position,
      current_turn: args.currentTurn,
      move_number: args.moveNumber,
      move_history: args.moveHistory,
      captured_pieces: args.capturedPieces,
      game_status: args.gameStatus,
      metadata: args.metadata,
    });
    return gameStateId;
  },
});

export const get = query({
  args: { id: v.id('game_states') },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const update = mutation({
  args: {
    id: v.id('game_states'),
    position: v.optional(v.string()),
    currentTurn: v.optional(v.union(v.literal('white'), v.literal('black'))),
    moveNumber: v.optional(v.number()),
    moveHistory: v.optional(v.array(v.string())),
    capturedPieces: v.optional(
      v.array(
        v.object({
          pieceTypeId: v.id('piece_types'),
          color: v.union(v.literal('white'), v.literal('black')),
          capturedAtMove: v.number(),
        })
      )
    ),
    gameStatus: v.optional(
      v.union(
        v.literal('active'),
        v.literal('checkmate'),
        v.literal('stalemate'),
        v.literal('draw'),
        v.literal('resigned')
      )
    ),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);
  },
});

export const remove = mutation({
  args: { id: v.id('game_states') },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});

export const list = query({
  args: {
    boardId: v.optional(v.id('boards')),
    gameStatus: v.optional(
      v.union(
        v.literal('active'),
        v.literal('checkmate'),
        v.literal('stalemate'),
        v.literal('draw'),
        v.literal('resigned')
      )
    ),
  },
  handler: async (ctx, args) => {
    let query = ctx.db.query('game_states');

    if (args.boardId) {
      query = query.filter(q => q.eq(q.field('board_id'), args.boardId));
    }

    if (args.gameStatus) {
      query = query.filter(q => q.eq(q.field('game_status'), args.gameStatus));
    }

    return await query.collect();
  },
});

export const getByBoardId = query({
  args: { boardId: v.id('boards') },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('game_states')
      .filter(q => q.eq(q.field('board_id'), args.boardId))
      .collect();
  },
});

export const getActiveGames = query({
  handler: async ctx => {
    return await ctx.db
      .query('game_states')
      .filter(q => q.eq(q.field('game_status'), 'active'))
      .collect();
  },
});
