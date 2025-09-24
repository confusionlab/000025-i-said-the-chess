/**
 * TypeScript interfaces for the Effects Engine
 */

/**
 * Game context passed to commands and event listeners
 */
export interface GameContext {
  gameState: GameState;
  event: string;
  sourcePiece?: Piece | null;
  targetPiece?: Piece | null;
  sourceSquare?: string;
  targetSquare?: string;
  metadata?: any;
}

/**
 * Game state interface
 */
export interface GameState {
  pieces: Piece[] | Record<string, Piece>;
  board?: Record<string, string | null>;
  metadata?: {
    carriedObjects?: Record<string, CarriedObject[]>;
    [key: string]: any;
  };
  [key: string]: any;
}

/**
 * Piece interface
 */
export interface Piece {
  id: string;
  name: string;
  type: string;
  color?: 'white' | 'black' | 'neutral';
  is_object_piece?: boolean;
  effects?: Effect[];
  statuses?: PieceStatus[];
  metadata?: {
    carriedObjects?: string[]; // Array of pieceTypeIds being carried
    [key: string]: any;
  };
  [key: string]: any;
}

/**
 * Effect configuration interface
 */
export interface Effect {
  id: string;
  name: string;
  trigger: {
    event: string;
    condition?: any; // Robust condition system
  };
  commands: Command[];
  priority?: number;
}

/**
 * Command interface
 */
export interface Command {
  command: string;
  params?: any;
}

/**
 * Piece status interface
 */
export interface PieceStatus {
  name: string;
  duration: number;
  appliedAt: number;
  metadata?: any;
}

/**
 * Carried object interface
 */
export interface CarriedObject {
  objectType: string;
  objectId: string;
  acquiredAt: number;
  sourceSquare: string;
  effects?: string[];
  metadata?: any;
}

/**
 * Command handler function type
 */
export type CommandHandler = (
  params: any,
  context: GameContext
) => Promise<any>;

/**
 * Event listener function type
 */
export type EventListener = (context: GameContext) => Promise<void>;

/**
 * Effect execution result
 */
export interface EffectExecutionResult {
  success: boolean;
  error?: string;
  commandsExecuted: number;
  executionTime: number;
}

/**
 * Game engine statistics
 */
export interface GameEngineStats {
  isExecuting: boolean;
  executionCount: number;
  maxExecutions: number;
  registeredCommands: string[];
  eventListeners: Map<string, number>;
}
