/**
 * Capture Restrictions System
 *
 * A configurable system for blocking or allowing piece captures based on conditions.
 * Integrates with the existing piece editor and effects system.
 */

import {
  Position,
  decodePiece,
  squareToCoords,
  coordsToSquare,
} from './serialization';
import {
  evaluateCondition as evaluateConditionShared,
  Condition,
  ConditionContext,
} from './conditions';

/**
 * Condition types for capture restrictions
 */
export interface HasCarriedObjectCondition {
  hasCarriedObject: {
    pieceTypeId: string;
  };
}

export interface HasAnyOfObjectsCondition {
  hasAnyOfObjects: {
    pieceTypeIds: string[];
  };
}

export interface LacksCarriedObjectCondition {
  lacksCarriedObject: {
    pieceTypeId: string;
  };
}

export interface HasMoreThanNumberOfCarriedObjectsCondition {
  hasMoreThanNumberOfCarriedObjects: {
    pieceTypeId: string;
    number: number;
  };
}

export interface DoesntHaveMoreThanNumberOfObjectsCondition {
  doesntHaveMoreThanNumberOfObjects: {
    pieceTypeId: string;
    number: number;
  };
}

export interface DoesntHaveAnyOfObjectsCondition {
  doesntHaveAnyOfObjects: {
    pieceTypeIds: string[];
  };
}

export type CaptureRestrictionCondition =
  | HasCarriedObjectCondition
  | HasAnyOfObjectsCondition
  | LacksCarriedObjectCondition
  | HasMoreThanNumberOfCarriedObjectsCondition
  | DoesntHaveMoreThanNumberOfObjectsCondition
  | DoesntHaveAnyOfObjectsCondition;

/**
 * Opponent piece type configuration
 */
export interface OpponentPieceType {
  type: 'all' | 'all_player_pieces' | 'all_object_pieces' | 'specific';
  specificPieceTypeId?: string; // Used when type is 'specific' (single piece)
  specificPieceTypeIds?: string[]; // Used when type is 'specific' (multiple pieces)
  except?: string[]; // Array of piece type IDs to exclude
}

/**
 * Capture restriction rule
 */
export interface CaptureRestrictionRule {
  condition?: CaptureRestrictionCondition; // Optional - if undefined, the rule always applies
  subject: 'attacker' | 'defender';
  opponentPieceType: string | OpponentPieceType; // Support both old string format and new object format
}

/**
 * Capture block configuration
 */
export interface CaptureBlock {
  blockRules: CaptureRestrictionRule[];
}

/**
 * Piece metadata with capture restrictions
 */
export interface PieceMetadata {
  captureBlock?: CaptureBlock;
  carriedObjects?: string[]; // Array of pieceTypeIds being carried
  [key: string]: any;
}

/**
 * Game state with piece metadata
 */
export interface GameStateWithMetadata {
  position: Position;
  metadata?: {
    pieceMetadata?: Record<string, PieceMetadata>;
    [key: string]: any;
  };
}

/**
 * Evaluate a condition against a piece's carried objects
 */
export function evaluateCondition(
  condition: CaptureRestrictionCondition,
  carriedObjects: string[]
): boolean {
  // Convert to shared condition format
  const conditionContext: ConditionContext = {
    sourcePiece: {
      id: '',
      type: '',
      metadata: {
        carriedObjects: carriedObjects,
      },
    },
  };

  // Convert legacy condition to shared condition format
  let sharedCondition: Condition;

  if ('hasCarriedObject' in condition) {
    sharedCondition = { hasCarriedObject: condition.hasCarriedObject };
  } else if ('hasAnyOfObjects' in condition) {
    sharedCondition = { hasAnyOfObjects: condition.hasAnyOfObjects };
  } else if ('lacksCarriedObject' in condition) {
    sharedCondition = { lacksCarriedObject: condition.lacksCarriedObject };
  } else if ('hasMoreThanNumberOfCarriedObjects' in condition) {
    sharedCondition = {
      hasMoreThanNumberOfCarriedObjects:
        condition.hasMoreThanNumberOfCarriedObjects,
    };
  } else if ('doesntHaveMoreThanNumberOfObjects' in condition) {
    sharedCondition = {
      doesntHaveMoreThanNumberOfObjects:
        condition.doesntHaveMoreThanNumberOfObjects,
    };
  } else if ('doesntHaveAnyOfObjects' in condition) {
    sharedCondition = {
      doesntHaveAnyOfObjects: condition.doesntHaveAnyOfObjects,
    };
  } else {
    return false;
  }

  return evaluateConditionShared(sharedCondition, conditionContext);
}

/**
 * Get carried objects for a piece
 */
export function getCarriedObjects(
  pieceId: string,
  gameState: GameStateWithMetadata
): string[] {
  const pieceMetadata = gameState.metadata?.pieceMetadata?.[pieceId];
  return pieceMetadata?.carriedObjects || [];
}

/**
 * Helper function to normalize opponent piece type to object format
 */
export function normalizeOpponentPieceType(
  opponentPieceType: string | OpponentPieceType
): OpponentPieceType {
  if (typeof opponentPieceType === 'string') {
    return {
      type: opponentPieceType as
        | 'all'
        | 'all_player_pieces'
        | 'all_object_pieces',
      except: [],
    };
  }
  return opponentPieceType;
}

/**
 * Check if a piece type matches the opponent piece type criteria
 */
export function matchesOpponentPieceType(
  pieceTypeId: string,
  opponentPieceType: string | OpponentPieceType,
  pieceMetadata?: { is_king?: boolean; is_object_piece?: boolean }
): boolean {
  const normalized = normalizeOpponentPieceType(opponentPieceType);

  // Check if piece is in the except list
  if (normalized.except && normalized.except.includes(pieceTypeId)) {
    return false;
  }

  switch (normalized.type) {
    case 'all':
      return true;
    case 'all_player_pieces':
      return !pieceMetadata?.is_object_piece;
    case 'all_object_pieces':
      return pieceMetadata?.is_object_piece === true;
    case 'specific':
      if (normalized.specificPieceTypeId) {
        return normalized.specificPieceTypeId === pieceTypeId;
      }
      if (normalized.specificPieceTypeIds) {
        return normalized.specificPieceTypeIds.includes(pieceTypeId);
      }
      return false;
    default:
      return false;
  }
}

/**
 * Get piece instance ID from piece identifier and position
 */
export function getPieceInstanceId(piece: string, square?: string): string {
  const { pieceTypeId, instanceId } = decodePiece(piece);
  if (instanceId) {
    return instanceId;
  }

  // If no instanceId, create one from pieceTypeId and square
  if (square) {
    return `${pieceTypeId}-${square}`;
  }

  // Fallback to just pieceTypeId if no square provided
  return pieceTypeId;
}

/**
 * Check if a capture is blocked by capture restrictions
 */
export function isCaptureBlocked(
  attackerPiece: string,
  defenderPiece: string,
  gameState: GameStateWithMetadata,
  rules: { pieceRules: Map<string, any> },
  attackerSquare?: string,
  defenderSquare?: string
): boolean {
  console.log('🔍 [CAPTURE RESTRICTIONS] Checking capture block:', {
    attackerPiece,
    defenderPiece,
    attackerSquare,
    defenderSquare,
    gameStateMetadata: gameState.metadata,
  });

  const { pieceTypeId: attackerTypeId } = decodePiece(attackerPiece);
  const { pieceTypeId: defenderTypeId } = decodePiece(defenderPiece);

  console.log('🔍 [CAPTURE RESTRICTIONS] Piece type IDs:', {
    attackerTypeId,
    defenderTypeId,
  });

  // Get piece metadata from the piece definitions
  const attackerPieceRule = rules.pieceRules.get(attackerTypeId);
  const defenderPieceRule = rules.pieceRules.get(defenderTypeId);

  const attackerMetadata = attackerPieceRule?.metadata;
  const defenderMetadata = defenderPieceRule?.metadata;

  console.log('🔍 [CAPTURE RESTRICTIONS] Piece metadata from rules:', {
    attackerMetadata: JSON.stringify(attackerMetadata, null, 2),
    defenderMetadata: JSON.stringify(defenderMetadata, null, 2),
    attackerPieceRule: JSON.stringify(attackerPieceRule, null, 2),
    defenderPieceRule: JSON.stringify(defenderPieceRule, null, 2),
  });

  // Check attacker's capture restrictions
  if (attackerMetadata?.captureBlock) {
    console.log(
      '🔍 [CAPTURE RESTRICTIONS] Checking attacker restrictions:',
      attackerMetadata.captureBlock
    );
    const isBlocked = checkCaptureBlockRules(
      attackerMetadata.captureBlock,
      attackerPiece,
      defenderPiece,
      gameState,
      rules,
      'attacker',
      attackerSquare,
      defenderSquare
    );
    console.log(
      '🔍 [CAPTURE RESTRICTIONS] Attacker restrictions result:',
      isBlocked
    );
    if (isBlocked) return true;
  }

  // Check defender's capture restrictions
  if (defenderMetadata?.captureBlock) {
    console.log(
      '🔍 [CAPTURE RESTRICTIONS] Checking defender restrictions:',
      defenderMetadata.captureBlock
    );
    const isBlocked = checkCaptureBlockRules(
      defenderMetadata.captureBlock,
      attackerPiece,
      defenderPiece,
      gameState,
      rules,
      'defender',
      attackerSquare,
      defenderSquare
    );
    console.log(
      '🔍 [CAPTURE RESTRICTIONS] Defender restrictions result:',
      isBlocked
    );
    if (isBlocked) return true;
  }

  console.log(
    '🔍 [CAPTURE RESTRICTIONS] No restrictions found, capture allowed'
  );
  return false;
}

/**
 * Check if an opponent piece type matches the rule's opponent type filter
 */
function checkOpponentTypeMatch(
  ruleOpponentType: string | OpponentPieceType,
  targetPiece: string,
  targetPieceTypeId: string
): boolean {
  const normalized = normalizeOpponentPieceType(ruleOpponentType);

  // Check if piece is in the except list
  if (normalized.except && normalized.except.includes(targetPieceTypeId)) {
    return false;
  }

  // Handle special filter values
  switch (normalized.type) {
    case 'all':
      return true; // Applies to all pieces

    case 'all_player_pieces':
      // Applies to any piece that belongs to a player (white/black)
      const { color } = decodePiece(targetPiece);
      return color === 'white' || color === 'black';

    case 'all_object_pieces':
      // Applies to any piece that is considered an object (neutral pieces)
      const { color: objectColor } = decodePiece(targetPiece);
      return objectColor === 'neutral';

    case 'specific':
      // Specific piece type ID(s)
      if (normalized.specificPieceTypeId) {
        return normalized.specificPieceTypeId === targetPieceTypeId;
      }
      if (normalized.specificPieceTypeIds) {
        return normalized.specificPieceTypeIds.includes(targetPieceTypeId);
      }
      return false;

    default:
      // Fallback for old string format
      if (typeof ruleOpponentType === 'string') {
        return ruleOpponentType === targetPieceTypeId;
      }
      return false;
  }
}

/**
 * Check capture block rules for a piece
 */
function checkCaptureBlockRules(
  captureBlock: CaptureBlock,
  attackerPiece: string,
  defenderPiece: string,
  gameState: GameStateWithMetadata,
  rules: { pieceRules: Map<string, any> },
  subject: 'attacker' | 'defender',
  attackerSquare?: string,
  defenderSquare?: string
): boolean {
  const { pieceTypeId: attackerTypeId } = decodePiece(attackerPiece);
  const { pieceTypeId: defenderTypeId } = decodePiece(defenderPiece);

  console.log('🔍 [CAPTURE RESTRICTIONS] Checking rules for', subject, ':', {
    attackerTypeId,
    defenderTypeId,
    rules: captureBlock.blockRules,
  });

  for (const rule of captureBlock.blockRules) {
    console.log('🔍 [CAPTURE RESTRICTIONS] Evaluating rule:', rule);

    // Self-oriented logic: Check if this rule's subject matches the current context
    // subject parameter tells us whether we're checking attacker's rules or defender's rules
    // rule.subject tells us when this rule should be active
    if (rule.subject !== subject) {
      console.log(
        '🔍 [CAPTURE RESTRICTIONS] Rule subject does not match context:',
        {
          ruleSubject: rule.subject,
          currentSubject: subject,
        }
      );
      continue; // Skip this rule - it doesn't apply in this context
    }

    // Check if this rule applies to the opponent piece type
    // For subject: "attacker", we check if the rule applies to what the attacker is trying to capture (defender)
    // For subject: "defender", we check if the rule applies to what is trying to capture the defender (attacker)
    const targetPiece = subject === 'attacker' ? defenderPiece : attackerPiece;
    const targetPieceTypeId =
      subject === 'attacker' ? defenderTypeId : attackerTypeId;

    // Check if rule applies to this piece type
    const ruleApplies = checkOpponentTypeMatch(
      rule.opponentPieceType,
      targetPiece,
      targetPieceTypeId
    );

    if (!ruleApplies) {
      console.log(
        '🔍 [CAPTURE RESTRICTIONS] Rule does not apply to target piece type:',
        {
          subject,
          ruleOpponentType: rule.opponentPieceType,
          targetPieceTypeId,
          attackerTypeId,
          defenderTypeId,
          targetPiece,
        }
      );
      continue;
    }

    console.log('🔍 [CAPTURE RESTRICTIONS] Rule applies, evaluating condition');

    // If no condition is specified, the rule always applies (always block)
    if (!rule.condition) {
      console.log(
        '🔍 [CAPTURE RESTRICTIONS] No condition specified (always), blocking capture!'
      );
      return true;
    }

    // Self-oriented: Always evaluate the condition on the piece that owns this rule
    const selfPiece = subject === 'attacker' ? attackerPiece : defenderPiece;
    const selfSquare = subject === 'attacker' ? attackerSquare : defenderSquare;
    const selfInstanceId = getPieceInstanceId(selfPiece, selfSquare);

    // Get carried objects for the self piece from game state metadata
    const carriedObjects = getCarriedObjects(selfInstanceId, gameState);

    console.log('🔍 [CAPTURE RESTRICTIONS] Self-oriented evaluation:', {
      selfPiece,
      selfSquare,
      selfInstanceId,
      carriedObjects,
      ruleSubject: rule.subject,
      currentSubject: subject,
    });

    // Evaluate the condition on the self piece
    const conditionResult = evaluateCondition(rule.condition, carriedObjects);

    console.log('🔍 [CAPTURE RESTRICTIONS] Condition evaluation:', {
      condition: rule.condition,
      carriedObjects,
      result: conditionResult,
    });

    // If condition is true, the capture is blocked
    if (conditionResult) {
      console.log(
        '🔍 [CAPTURE RESTRICTIONS] Condition is true, blocking capture!'
      );
      return true;
    }
  }

  return false;
}

/**
 * Get all capture restrictions for a piece
 */
export function getCaptureRestrictions(
  pieceInstanceId: string,
  gameState: GameStateWithMetadata
): CaptureBlock | null {
  const pieceMetadata = gameState.metadata?.pieceMetadata?.[pieceInstanceId];
  return pieceMetadata?.captureBlock || null;
}

/**
 * Add capture restriction to a piece
 */
export function addCaptureRestriction(
  pieceInstanceId: string,
  rule: CaptureRestrictionRule,
  gameState: GameStateWithMetadata
): GameStateWithMetadata {
  const newGameState = { ...gameState };

  if (!newGameState.metadata) {
    newGameState.metadata = {};
  }

  if (!newGameState.metadata.pieceMetadata) {
    newGameState.metadata.pieceMetadata = {};
  }

  if (!newGameState.metadata.pieceMetadata[pieceInstanceId]) {
    newGameState.metadata.pieceMetadata[pieceInstanceId] = {};
  }

  if (!newGameState.metadata.pieceMetadata[pieceInstanceId].captureBlock) {
    newGameState.metadata.pieceMetadata[pieceInstanceId].captureBlock = {
      blockRules: [],
    };
  }

  newGameState.metadata.pieceMetadata[
    pieceInstanceId
  ].captureBlock!.blockRules.push(rule);

  return newGameState;
}

/**
 * Remove capture restriction from a piece
 */
export function removeCaptureRestriction(
  pieceInstanceId: string,
  ruleIndex: number,
  gameState: GameStateWithMetadata
): GameStateWithMetadata {
  const newGameState = { ...gameState };

  if (!newGameState.metadata?.pieceMetadata?.[pieceInstanceId]?.captureBlock) {
    return newGameState;
  }

  const blockRules =
    newGameState.metadata.pieceMetadata[pieceInstanceId].captureBlock!
      .blockRules;
  if (ruleIndex >= 0 && ruleIndex < blockRules.length) {
    blockRules.splice(ruleIndex, 1);
  }

  return newGameState;
}

/**
 * Update carried objects for a piece
 */
export function updateCarriedObjects(
  pieceInstanceId: string,
  carriedObjects: string[],
  gameState: GameStateWithMetadata
): GameStateWithMetadata {
  const newGameState = { ...gameState };

  if (!newGameState.metadata) {
    newGameState.metadata = {};
  }

  if (!newGameState.metadata.pieceMetadata) {
    newGameState.metadata.pieceMetadata = {};
  }

  if (!newGameState.metadata.pieceMetadata[pieceInstanceId]) {
    newGameState.metadata.pieceMetadata[pieceInstanceId] = {};
  }

  newGameState.metadata.pieceMetadata[pieceInstanceId].carriedObjects = [
    ...carriedObjects,
  ];

  return newGameState;
}

/**
 * Add carried object to a piece
 */
export function addCarriedObject(
  pieceInstanceId: string,
  objectTypeId: string,
  gameState: GameStateWithMetadata
): GameStateWithMetadata {
  const currentObjects = getCarriedObjects(pieceInstanceId, gameState);
  const newObjects = [...currentObjects, objectTypeId];
  return updateCarriedObjects(pieceInstanceId, newObjects, gameState);
}

/**
 * Remove carried object from a piece
 */
export function removeCarriedObject(
  pieceInstanceId: string,
  objectTypeId: string,
  gameState: GameStateWithMetadata
): GameStateWithMetadata {
  const currentObjects = getCarriedObjects(pieceInstanceId, gameState);
  const newObjects = currentObjects.filter(id => id !== objectTypeId);
  return updateCarriedObjects(pieceInstanceId, newObjects, gameState);
}

/**
 * Initialize game state metadata from piece metadata
 * This should be called when starting a new game or loading a position
 */
export function initializeGameStateMetadata(
  position: Position,
  pieceMetadata: Record<string, any> // Map of pieceTypeId to piece metadata
): GameStateWithMetadata {
  const gameStateMetadata: Record<string, PieceMetadata> = {};

  // Iterate through all pieces on the board
  for (let row = 0; row < position.board.length; row++) {
    const boardRow = position.board[row];
    if (!boardRow) continue;

    for (let col = 0; col < boardRow.length; col++) {
      const piece = boardRow[col];
      if (!piece) continue;

      const { pieceTypeId } = decodePiece(piece);
      const square = coordsToSquare(row, col);
      const instanceId = getPieceInstanceId(piece, square);

      // Copy piece metadata to game state metadata
      if (pieceMetadata[pieceTypeId]) {
        gameStateMetadata[instanceId] = {
          ...pieceMetadata[pieceTypeId],
          carriedObjects: pieceMetadata[pieceTypeId].carriedObjects || [],
        };
      }
    }
  }

  return {
    position,
    metadata: {
      pieceMetadata: gameStateMetadata,
    },
  };
}
