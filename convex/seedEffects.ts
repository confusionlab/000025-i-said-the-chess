import { mutation } from './_generated/server';

export const seedEffects = mutation({
  args: {},
  handler: async ctx => {
    // Check if effects already exist
    const existingEffects = await ctx.db.query('effects').collect();
    if (existingEffects.length > 0) {
      return { message: 'Effects already exist, skipping seed' };
    }

    const effects = [
      {
        name: 'Explode on Captured',
        plan: {
          trigger: {
            event: 'OnCaptured',
          },
          steps: [
            {
              op: 'explode',
              params: {
                area: 'square',
                radius: 1,
                affects: 'all',
              },
            },
          ],
          priority: 10,
        },
        version: 1,
        metadata: {
          description: 'Explodes all pieces in a 3x3 area when captured',
        },
      },
      {
        name: 'Spawn on Capture',
        plan: {
          trigger: {
            event: 'OnCapture',
          },
          steps: [
            {
              op: 'spawn',
              params: {
                pieceType: 'pawn',
                color: 'same',
                location: 'capture_square',
                limit: 1,
              },
            },
          ],
          priority: 5,
        },
        version: 1,
        metadata: {
          description: 'Spawns a pawn at the capture square when capturing',
        },
      },
      {
        name: 'Teleport on Move',
        plan: {
          trigger: {
            event: 'OnMove',
          },
          steps: [
            {
              op: 'transform',
              params: {
                action: 'teleport',
                target: 'self',
                location: 'random_empty',
                condition: 'randomChance',
                chance: 0.3,
              },
            },
          ],
          priority: 15,
        },
        version: 1,
        metadata: {
          description:
            'Teleports to a random empty square after moving (30% chance)',
        },
      },
      {
        name: 'Burning Status',
        plan: {
          trigger: {
            event: 'OnTurnStart',
          },
          steps: [
            {
              op: 'if',
              params: {
                condition: {
                  type: 'hasStatus',
                  status: 'burning',
                  target: 'self',
                },
                then: [
                  {
                    op: 'explode',
                    params: {
                      area: 'cross',
                      radius: 1,
                      affects: 'enemy',
                    },
                  },
                  {
                    op: 'status',
                    params: {
                      action: 'decrement',
                      status: 'burning',
                      target: 'self',
                    },
                  },
                ],
              },
            },
          ],
          priority: 20,
        },
        version: 1,
        metadata: {
          description:
            'Damages adjacent enemy pieces when burning status is active',
        },
      },
      {
        name: 'Polymorph on Capture',
        plan: {
          trigger: {
            event: 'OnCapture',
          },
          steps: [
            {
              op: 'if',
              params: {
                condition: {
                  type: 'pieceTypeIs',
                  pieceType: 'knight',
                  target: 'captured',
                },
                then: [
                  {
                    op: 'transform',
                    params: {
                      action: 'changeType',
                      target: 'self',
                      newType: 'queen',
                    },
                  },
                ],
              },
            },
          ],
          priority: 8,
        },
        version: 1,
        metadata: {
          description: 'Transforms into a queen when capturing a knight',
        },
      },
      {
        name: 'Chain Reaction',
        plan: {
          trigger: {
            event: 'OnCaptured',
          },
          steps: [
            {
              op: 'sequence',
              params: {
                steps: [
                  {
                    op: 'explode',
                    params: {
                      area: 'square',
                      radius: 1,
                      affects: 'enemy',
                    },
                  },
                  {
                    op: 'spawn',
                    params: {
                      pieceType: 'pawn',
                      color: 'enemy',
                      location: 'self',
                      condition: 'randomChance',
                      chance: 0.5,
                    },
                  },
                ],
              },
            },
          ],
          priority: 12,
        },
        version: 1,
        metadata: {
          description:
            'Explodes and has a chance to spawn an enemy pawn when captured',
        },
      },
    ];

    for (const effect of effects) {
      await ctx.db.insert('effects', effect);
    }

    return { message: `Seeded ${effects.length} effects successfully` };
  },
});
