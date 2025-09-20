import { mutation } from './_generated/server';

export const seedPieces = mutation({
  args: {},
  handler: async ctx => {
    // Check if pieces already exist
    const existingPieces = await ctx.db.query('piece_types').collect();
    if (existingPieces.length > 0) {
      return { message: 'Pieces already exist, skipping seed' };
    }

    // Standard Chess Pieces
    const standardPieces = [
      {
        name: 'Pawn',
        movement: {
          pattern: [
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 1, 0, 0], // Can move forward 1 square normally
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
          ],
          infiniteRays: [
            false,
            false,
            false,
            false,
            false,
            false,
            false,
            false,
          ], // [up, down, left, right, up-left, up-right, down-left, down-right]
          canJump: false,
          firstMove: [
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 1, 0, 0], // Can move forward 2 squares on first move
            [0, 0, 1, 0, 0],
            [0, 0, 0, 0, 0],
          ],
        },
        art_asset_id: undefined,
        effect_triggers: [],
        is_king: false,
        metadata: { description: 'Standard chess pawn' },
      },
      {
        name: 'Rook',
        movement: {
          pattern: [
            [0, 1, 0, 1, 0],
            [0, 1, 0, 1, 0],
            [1, 0, 1, 0, 1],
            [0, 1, 0, 1, 0],
            [0, 1, 0, 1, 0],
          ],
          infiniteRays: [true, true, true, true, true, true, true, true], // [up, down, left, right, up-left, up-right, down-left, down-right]
          canJump: false,
        },
        art_asset_id: undefined,
        effect_triggers: [],
        is_king: false,
        metadata: { description: 'Standard chess rook' },
      },
      {
        name: 'Knight',
        movement: {
          pattern: [
            [1, 0, 1, 0, 1],
            [0, 0, 0, 0, 0],
            [1, 0, 1, 0, 1],
            [0, 0, 0, 0, 0],
            [1, 0, 1, 0, 1],
          ],
          infiniteRays: [
            false,
            false,
            false,
            false,
            false,
            false,
            false,
            false,
          ], // [up, down, left, right, up-left, up-right, down-left, down-right]
          canJump: true,
        },
        art_asset_id: undefined,
        effect_triggers: [],
        is_king: false,
        metadata: { description: 'Standard chess knight' },
      },
      {
        name: 'Bishop',
        movement: {
          pattern: [
            [1, 0, 0, 0, 1],
            [0, 1, 0, 1, 0],
            [0, 0, 1, 0, 0],
            [0, 1, 0, 1, 0],
            [1, 0, 0, 0, 1],
          ],
          infiniteRays: [true, true, true, true, true, true, true, true], // [up, down, left, right, up-left, up-right, down-left, down-right]
          canJump: false,
        },
        art_asset_id: undefined,
        effect_triggers: [],
        is_king: false,
        metadata: { description: 'Standard chess bishop' },
      },
      {
        name: 'Queen',
        movement: {
          pattern: [
            [1, 1, 1, 1, 1],
            [1, 0, 0, 0, 1],
            [1, 0, 1, 0, 1],
            [1, 0, 0, 0, 1],
            [1, 1, 1, 1, 1],
          ],
          infiniteRays: [true, true, true, true, true, true, true, true], // [up, down, left, right, up-left, up-right, down-left, down-right]
          canJump: false,
        },
        art_asset_id: undefined,
        effect_triggers: [],
        is_king: false,
        metadata: { description: 'Standard chess queen' },
      },
      {
        name: 'King',
        movement: {
          pattern: [
            [1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1],
          ],
          infiniteRays: [
            false,
            false,
            false,
            false,
            false,
            false,
            false,
            false,
          ], // [up, down, left, right, up-left, up-right, down-left, down-right]
          canJump: false,
        },
        art_asset_id: undefined,
        effect_triggers: [],
        is_king: true,
        metadata: { description: 'Standard chess king' },
      },
    ];

    // Custom Pieces with Effects
    const customPieces = [
      {
        name: 'Exploding Pawn',
        movement: {
          pattern: [
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 1, 0, 0],
            [0, 0, 1, 0, 0],
            [0, 0, 0, 0, 0],
          ],
          infiniteRays: [
            false,
            false,
            false,
            false,
            false,
            false,
            false,
            false,
          ], // [up, down, left, right, up-left, up-right, down-left, down-right]
          canJump: false,
          firstMove: [
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 1, 0, 0],
            [0, 0, 1, 0, 0],
            [0, 0, 0, 0, 0],
          ],
        },
        art_asset_id: undefined,
        effect_triggers: ['Explode on Captured'],
        is_king: false,
        metadata: { description: 'Pawn that explodes when captured' },
      },
      {
        name: 'Teleporting Knight',
        movement: {
          pattern: [
            [1, 0, 1, 0, 1],
            [0, 0, 0, 0, 0],
            [1, 0, 1, 0, 1],
            [0, 0, 0, 0, 0],
            [1, 0, 1, 0, 1],
          ],
          infiniteRays: [
            false,
            false,
            false,
            false,
            false,
            false,
            false,
            false,
          ], // [up, down, left, right, up-left, up-right, down-left, down-right]
          canJump: true,
        },
        art_asset_id: undefined,
        effect_triggers: ['Teleport on Move'],
        is_king: false,
        metadata: { description: 'Knight that teleports after moving' },
      },
      {
        name: 'Spawning Rook',
        movement: {
          pattern: [
            [0, 1, 0, 1, 0],
            [0, 1, 0, 1, 0],
            [1, 0, 1, 0, 1],
            [0, 1, 0, 1, 0],
            [0, 1, 0, 1, 0],
          ],
          infiniteRays: [true, true, true, true, true, true, true, true], // [up, down, left, right, up-left, up-right, down-left, down-right]
          canJump: false,
        },
        art_asset_id: undefined,
        effect_triggers: ['Spawn on Capture'],
        is_king: false,
        metadata: { description: 'Rook that spawns a pawn when capturing' },
      },
    ];

    const allPieces = [...standardPieces, ...customPieces];

    for (const piece of allPieces) {
      await ctx.db.insert('piece_types', piece);
    }

    return { message: `Seeded ${allPieces.length} pieces successfully` };
  },
});
