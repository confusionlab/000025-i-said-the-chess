import { v } from 'convex/values';

import { mutation, query } from './_generated/server';

// Board validation function
async function validateBoardState(ctx: any, boardData: any) {
  const errors: string[] = [];

  // Validate basic requirements
  if (!boardData.name || boardData.name.trim().length === 0) {
    errors.push('Board name is required');
  }

  if (boardData.size.rows < 4 || boardData.size.cols < 4) {
    errors.push('Board must be at least 4×4');
  }

  if (boardData.size.rows > 12 || boardData.size.cols > 12) {
    errors.push('Board cannot be larger than 12×12');
  }

  // Get all piece types to validate kings
  const pieceTypes = await ctx.db.query('piece_types').collect();
  // const kingPieces = pieceTypes.filter((piece: any) => piece.is_king);

  // Check for exactly one king per color (only for white and black pieces)
  for (const color of ['white', 'black']) {
    const colorKings = boardData.layout.filter((piece: any) => {
      const pieceType = pieceTypes.find(
        (p: any) => p._id === piece.piece_type_id
      );
      return piece.color === color && pieceType?.is_king;
    });

    if (colorKings.length === 0) {
      errors.push(`Board must have exactly one ${color} king`);
    } else if (colorKings.length > 1) {
      errors.push(`Board must have only one ${color} king`);
    }
  }

  // Validate piece positions are within board bounds
  for (const piece of boardData.layout) {
    const [col, row] = [piece.square[0], piece.square.slice(1)];
    const colIndex = col.charCodeAt(0) - 97; // 'a' = 0, 'b' = 1, etc.
    const rowIndex = parseInt(row);

    if (
      colIndex < 0 ||
      colIndex >= boardData.size.cols ||
      rowIndex < 1 ||
      rowIndex > boardData.size.rows
    ) {
      errors.push(`Piece at ${piece.square} is outside board bounds`);
    }
  }

  // Validate no duplicate pieces on same square
  const squares = boardData.layout.map((p: any) => p.square);
  const uniqueSquares = new Set(squares);
  if (squares.length !== uniqueSquares.size) {
    errors.push('Multiple pieces cannot be placed on the same square');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

export const list = query({
  args: {},
  handler: async ctx => {
    return await ctx.db.query('boards').collect();
  },
});

export const get = query({
  args: { id: v.id('boards') },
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
    layout: v.array(
      v.object({
        square: v.string(),
        piece_type_id: v.id('piece_types'),
        color: v.union(
          v.literal('white'),
          v.literal('black'),
          v.literal('neutral')
        ),
        initial_status: v.optional(v.string()),
      })
    ),
  },
  handler: async (ctx, args) => {
    // Validate board state before saving
    const validation = await validateBoardState(ctx, args);
    if (!validation.isValid) {
      throw new Error(`Invalid board state: ${validation.errors.join(', ')}`);
    }

    return await ctx.db.insert('boards', args);
  },
});

export const update = mutation({
  args: {
    id: v.id('boards'),
    name: v.optional(v.string()),
    size: v.optional(
      v.object({
        rows: v.number(),
        cols: v.number(),
      })
    ),
    layout: v.optional(
      v.array(
        v.object({
          square: v.string(),
          piece_type_id: v.id('piece_types'),
          color: v.union(
            v.literal('white'),
            v.literal('black'),
            v.literal('neutral')
          ),
          initial_status: v.optional(v.string()),
        })
      )
    ),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;

    // Get existing board data and merge with updates
    const existingBoard = await ctx.db.get(id);
    if (!existingBoard) {
      throw new Error('Board not found');
    }

    const mergedData = {
      name: updates.name ?? existingBoard.name,
      size: updates.size ?? existingBoard.size,
      layout: updates.layout ?? existingBoard.layout,
    };

    // Validate board state before updating
    const validation = await validateBoardState(ctx, mergedData);
    if (!validation.isValid) {
      throw new Error(`Invalid board state: ${validation.errors.join(', ')}`);
    }

    return await ctx.db.patch(id, updates);
  },
});

export const remove = mutation({
  args: { id: v.id('boards') },
  handler: async (ctx, args) => {
    return await ctx.db.delete(args.id);
  },
});

export const duplicate = mutation({
  args: { id: v.id('boards') },
  handler: async (ctx, args) => {
    const originalBoard = await ctx.db.get(args.id);
    if (!originalBoard) {
      throw new Error('Board not found');
    }

    // Create a copy with a new name
    const duplicatedBoard = {
      name: `${originalBoard.name} (Copy)`,
      size: originalBoard.size,
      layout: originalBoard.layout,
      metadata: originalBoard.metadata,
    };

    // Validate the duplicated board
    const validation = await validateBoardState(ctx, duplicatedBoard);
    if (!validation.isValid) {
      throw new Error(`Invalid board state: ${validation.errors.join(', ')}`);
    }

    return await ctx.db.insert('boards', duplicatedBoard);
  },
});
