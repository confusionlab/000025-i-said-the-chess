/**
 * Unified Condition System
 *
 * A robust, modular condition system that can be used by both the blocking system
 * and the effects system. Provides type-safe condition evaluation with extensible
 * condition types.
 */

/**
 * Base condition types for piece carrying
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

/**
 * Piece-based condition types
 */
export interface SourcePieceTypeCondition {
  sourcePieceType: string;
}

export interface SourcePieceColorCondition {
  sourcePieceColor: 'white' | 'black' | 'neutral';
}

export interface SourcePieceIsObjectCondition {
  sourcePieceIsObject: boolean;
}

export interface TargetPieceTypeCondition {
  targetPieceType: string;
}

export interface TargetPieceColorCondition {
  targetPieceColor: 'white' | 'black' | 'neutral';
}

export interface TargetPieceIsObjectCondition {
  targetPieceIsObject: boolean;
}

/**
 * Game state condition types
 */
export interface GameStatusCondition {
  gameStatus: string;
}

export interface CurrentTurnCondition {
  currentTurn: string;
}

/**
 * Position-based condition types
 */
export interface SourceSquareCondition {
  sourceSquare: string;
}

export interface TargetSquareCondition {
  targetSquare: string;
}

/**
 * Custom condition type
 */
export interface CustomCondition {
  custom: (context: any) => boolean;
}

/**
 * Union type for all condition types
 */
export type Condition =
  | HasCarriedObjectCondition
  | HasAnyOfObjectsCondition
  | LacksCarriedObjectCondition
  | HasMoreThanNumberOfCarriedObjectsCondition
  | DoesntHaveMoreThanNumberOfObjectsCondition
  | DoesntHaveAnyOfObjectsCondition
  | SourcePieceTypeCondition
  | SourcePieceColorCondition
  | SourcePieceIsObjectCondition
  | TargetPieceTypeCondition
  | TargetPieceColorCondition
  | TargetPieceIsObjectCondition
  | GameStatusCondition
  | CurrentTurnCondition
  | SourceSquareCondition
  | TargetSquareCondition
  | CustomCondition;

/**
 * Game context interface for condition evaluation
 */
export interface ConditionContext {
  sourcePiece?: {
    id: string;
    type: string;
    color?: 'white' | 'black' | 'neutral';
    is_object_piece?: boolean;
    metadata?: {
      carriedObjects?: string[];
      [key: string]: any;
    };
  };
  targetPiece?: {
    id: string;
    type: string;
    color?: 'white' | 'black' | 'neutral';
    is_object_piece?: boolean;
    metadata?: {
      carriedObjects?: string[];
      [key: string]: any;
    };
  };
  sourceSquare?: string;
  targetSquare?: string;
  gameState?: {
    metadata?: {
      gameStatus?: string;
      currentTurn?: string;
      [key: string]: any;
    };
    [key: string]: any;
  };
  [key: string]: any;
}

/**
 * Evaluate a condition against a context
 */
export function evaluateCondition(
  condition: Condition,
  context: ConditionContext
): boolean {
  try {
    // Carrying object conditions
    if ('hasCarriedObject' in condition) {
      const carriedObjects =
        context.sourcePiece?.metadata?.carriedObjects || [];
      return carriedObjects.includes(condition.hasCarriedObject.pieceTypeId);
    }

    if ('hasAnyOfObjects' in condition) {
      const carriedObjects =
        context.sourcePiece?.metadata?.carriedObjects || [];
      return condition.hasAnyOfObjects.pieceTypeIds.some(id =>
        carriedObjects.includes(id)
      );
    }

    if ('lacksCarriedObject' in condition) {
      const carriedObjects =
        context.sourcePiece?.metadata?.carriedObjects || [];
      return !carriedObjects.includes(condition.lacksCarriedObject.pieceTypeId);
    }

    if ('hasMoreThanNumberOfCarriedObjects' in condition) {
      const carriedObjects =
        context.sourcePiece?.metadata?.carriedObjects || [];
      const count = carriedObjects.filter(
        id => id === condition.hasMoreThanNumberOfCarriedObjects.pieceTypeId
      ).length;
      return count > condition.hasMoreThanNumberOfCarriedObjects.number;
    }

    if ('doesntHaveMoreThanNumberOfObjects' in condition) {
      const carriedObjects =
        context.sourcePiece?.metadata?.carriedObjects || [];
      const count = carriedObjects.filter(
        id => id === condition.doesntHaveMoreThanNumberOfObjects.pieceTypeId
      ).length;
      return count <= condition.doesntHaveMoreThanNumberOfObjects.number;
    }

    if ('doesntHaveAnyOfObjects' in condition) {
      const carriedObjects =
        context.sourcePiece?.metadata?.carriedObjects || [];
      return !condition.doesntHaveAnyOfObjects.pieceTypeIds.some(id =>
        carriedObjects.includes(id)
      );
    }

    // Piece-based conditions
    if ('sourcePieceType' in condition) {
      return context.sourcePiece?.type === condition.sourcePieceType;
    }

    if ('sourcePieceColor' in condition) {
      return context.sourcePiece?.color === condition.sourcePieceColor;
    }

    if ('sourcePieceIsObject' in condition) {
      return (
        context.sourcePiece?.is_object_piece === condition.sourcePieceIsObject
      );
    }

    if ('targetPieceType' in condition) {
      return context.targetPiece?.type === condition.targetPieceType;
    }

    if ('targetPieceColor' in condition) {
      return context.targetPiece?.color === condition.targetPieceColor;
    }

    if ('targetPieceIsObject' in condition) {
      return (
        context.targetPiece?.is_object_piece === condition.targetPieceIsObject
      );
    }

    // Game state conditions
    if ('gameStatus' in condition) {
      return context.gameState?.metadata?.gameStatus === condition.gameStatus;
    }

    if ('currentTurn' in condition) {
      return context.gameState?.metadata?.currentTurn === condition.currentTurn;
    }

    // Position-based conditions
    if ('sourceSquare' in condition) {
      return context.sourceSquare === condition.sourceSquare;
    }

    if ('targetSquare' in condition) {
      return context.targetSquare === condition.targetSquare;
    }

    // Custom condition (unified object-based system)
    if ('custom' in condition) {
      if (typeof condition.custom !== 'object' || condition.custom === null) {
        console.warn('Custom condition must be an object:', condition.custom);
        return false;
      }

      const customObj = condition.custom as any;

      // Handle 'and' logic
      if (customObj.type === 'and' && Array.isArray(customObj.conditions)) {
        return customObj.conditions.every((subCondition: any) =>
          evaluateCondition(subCondition, context)
        );
      }

      // Handle 'or' logic
      if (customObj.type === 'or' && Array.isArray(customObj.conditions)) {
        return customObj.conditions.some((subCondition: any) =>
          evaluateCondition(subCondition, context)
        );
      }

      // Handle 'targetPieceIn' logic
      if (
        customObj.type === 'targetPieceIn' &&
        Array.isArray(customObj.pieceTypeIds)
      ) {
        return customObj.pieceTypeIds.includes(context.targetPiece?.type);
      }

      // Handle 'sourcePieceIn' logic
      if (
        customObj.type === 'sourcePieceIn' &&
        Array.isArray(customObj.pieceTypeIds)
      ) {
        return customObj.pieceTypeIds.includes(context.sourcePiece?.type);
      }

      // Handle 'all' - matches any piece
      if (customObj.type === 'all') {
        return !!context.targetPiece; // True if there is a target piece
      }

      // Handle 'all_player_pieces' - matches any non-object piece (source piece for capture events)
      if (customObj.type === 'all_player_pieces') {
        return !!context.sourcePiece && !context.sourcePiece.is_object_piece;
      }

      // Handle 'all_object_pieces' - matches any object piece
      if (customObj.type === 'all_object_pieces') {
        return (
          !!context.targetPiece && context.targetPiece.is_object_piece === true
        );
      }

      console.warn('Unknown custom condition type:', customObj.type);
      return false;
    }

    return false;
  } catch (error) {
    console.error('Error evaluating condition:', error);
    return false;
  }
}

/**
 * Evaluate multiple conditions with AND logic
 */
export function evaluateConditions(
  conditions: Condition[],
  context: ConditionContext
): boolean {
  return conditions.every(condition => evaluateCondition(condition, context));
}

/**
 * Evaluate multiple conditions with OR logic
 */
export function evaluateConditionsOr(
  conditions: Condition[],
  context: ConditionContext
): boolean {
  return conditions.some(condition => evaluateCondition(condition, context));
}
