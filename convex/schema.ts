import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  piece_types: defineTable({
    name: v.string(),
    movement: v.object({
      baseMovement: v.object({
        pattern: v.array(v.array(v.number())), // 5x5 grid pattern
        infiniteRays: v.array(v.boolean()), // 8-element array for each direction
        canJump: v.boolean(),
      }),
      specialFirstMovement: v.optional(
        v.object({
          pattern: v.array(v.array(v.number())), // 5x5 grid pattern
          infiniteRays: v.array(v.boolean()), // 8-element array for each direction
          canJump: v.boolean(),
        })
      ),
      specialCaptureMovement: v.optional(
        v.object({
          pattern: v.array(v.array(v.number())), // 5x5 grid pattern
          infiniteRays: v.array(v.boolean()), // 8-element array for each direction
          canJump: v.boolean(),
        })
      ),
    }),
    art_asset_id: v.optional(v.id('assets')),
    effects: v.optional(
      v.array(
        v.object({
          id: v.string(),
          name: v.string(),
          trigger: v.object({
            event: v.string(),
            condition: v.optional(
              v.union(
                // Carrying object conditions
                v.object({
                  hasCarriedObject: v.object({
                    pieceTypeId: v.string(),
                  }),
                }),
                v.object({
                  hasAnyOfObjects: v.object({
                    pieceTypeIds: v.array(v.string()),
                  }),
                }),
                v.object({
                  lacksCarriedObject: v.object({
                    pieceTypeId: v.string(),
                  }),
                }),
                v.object({
                  hasMoreThanNumberOfCarriedObjects: v.object({
                    pieceTypeId: v.string(),
                    number: v.number(),
                  }),
                }),
                v.object({
                  doesntHaveMoreThanNumberOfObjects: v.object({
                    pieceTypeId: v.string(),
                    number: v.number(),
                  }),
                }),
                v.object({
                  doesntHaveAnyOfObjects: v.object({
                    pieceTypeIds: v.array(v.string()),
                  }),
                }),
                // Piece-based conditions
                v.object({
                  sourcePieceType: v.string(),
                }),
                v.object({
                  sourcePieceColor: v.union(
                    v.literal('white'),
                    v.literal('black'),
                    v.literal('neutral')
                  ),
                }),
                v.object({
                  sourcePieceIsObject: v.boolean(),
                }),
                v.object({
                  targetPieceType: v.string(),
                }),
                v.object({
                  targetPieceColor: v.union(
                    v.literal('white'),
                    v.literal('black'),
                    v.literal('neutral')
                  ),
                }),
                v.object({
                  targetPieceIsObject: v.boolean(),
                }),
                // Game state conditions
                v.object({
                  gameStatus: v.string(),
                }),
                v.object({
                  currentTurn: v.string(),
                }),
                // Position-based conditions
                v.object({
                  sourceSquare: v.string(),
                }),
                v.object({
                  targetSquare: v.string(),
                }),
                // Custom condition
                v.object({
                  custom: v.any(), // Function or complex object
                })
              )
            ),
          }),
          commands: v.array(
            v.object({
              command: v.string(),
              params: v.optional(v.any()),
            })
          ),
          priority: v.optional(v.number()),
        })
      )
    ),
    is_king: v.boolean(),
    is_object_piece: v.boolean(),
    can_promote: v.optional(v.boolean()),
    promotion_options: v.optional(v.array(v.id('piece_types'))), // Array of piece type IDs this piece can promote to
    tags: v.optional(v.array(v.string())), // Array of tag strings for filtering and categorization
    metadata: v.optional(
      v.object({
        captureBlock: v.optional(
          v.object({
            blockRules: v.array(
              v.object({
                condition: v.optional(
                  v.union(
                    v.object({
                      hasCarriedObject: v.object({
                        pieceTypeId: v.string(),
                      }),
                    }),
                    v.object({
                      hasAnyOfObjects: v.object({
                        pieceTypeIds: v.array(v.string()),
                      }),
                    }),
                    v.object({
                      lacksCarriedObject: v.object({
                        pieceTypeId: v.string(),
                      }),
                    }),
                    v.object({
                      hasMoreThanNumberOfCarriedObjects: v.object({
                        pieceTypeId: v.string(),
                        number: v.number(),
                      }),
                    }),
                    v.object({
                      doesntHaveMoreThanNumberOfObjects: v.object({
                        pieceTypeId: v.string(),
                        number: v.number(),
                      }),
                    }),
                    v.object({
                      doesntHaveAnyOfObjects: v.object({
                        pieceTypeIds: v.array(v.string()),
                      }),
                    })
                  )
                ),
                subject: v.union(v.literal('attacker'), v.literal('defender')),
                opponentPieceType: v.object({
                  type: v.union(
                    v.literal('all'),
                    v.literal('all_player_pieces'),
                    v.literal('all_object_pieces'),
                    v.literal('specific')
                  ),
                  specificPieceTypeId: v.optional(v.string()),
                  specificPieceTypeIds: v.optional(v.array(v.string())),
                  except: v.optional(v.array(v.string())),
                }),
              })
            ),
          })
        ),
        carriedObjects: v.optional(v.array(v.string())),
        // Allow additional metadata fields
        additionalMetadata: v.optional(v.any()),
      })
    ),
  })
    .index('by_name', ['name'])
    .index('by_is_king', ['is_king'])
    .index('by_tags', ['tags']),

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
        color: v.union(
          v.literal('white'),
          v.literal('black'),
          v.literal('neutral')
        ),
        initial_status: v.optional(v.string()),
      })
    ),
    metadata: v.optional(v.any()),
  })
    .index('by_name', ['name'])
    .index('by_size', ['size.rows', 'size.cols']),

  assets: defineTable({
    url: v.string(),
    thumb_256_url: v.optional(v.string()),
    thumb_128_url: v.optional(v.string()),
    mime: v.optional(v.string()),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    content_hash: v.optional(v.string()),
    original_name: v.optional(v.string()),
    file_size: v.optional(v.number()),
    metadata: v.optional(v.any()),
  })
    .index('by_content_hash', ['content_hash'])
    .index('by_mime', ['mime'])
    .index('by_file_size', ['file_size']),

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
    .index('by_game_status', ['game_status']),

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
