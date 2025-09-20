import { create } from 'zustand';

export interface BoardLayout {
    square: string; // e.g., "a1"
    pieceTypeId: string;
    color: 'white' | 'black';
    initialStatus?: string;
}

export interface Board {
    id: string;
    name: string;
    size: {
        rows: number;
        cols: number;
    };
    layout: BoardLayout[];
    promotionRules: Record<string, string[]>; // pieceTypeId -> allowed promotion pieceTypeIds
    createdAt: Date;
    updatedAt: Date;
}

interface BoardsState {
    boards: Board[];
    selectedBoard: Board | null;

    // Actions
    addBoard: (board: Omit<Board, 'id' | 'createdAt' | 'updatedAt'>) => void;
    updateBoard: (id: string, updates: Partial<Board>) => void;
    deleteBoard: (id: string) => void;
    setSelectedBoard: (board: Board | null) => void;
    getBoardById: (id: string) => Board | undefined;
    validateBoard: (board: Board) => { isValid: boolean; errors: string[] };
}

export const useBoardsStore = create<BoardsState>((set, get) => ({
    boards: [],
    selectedBoard: null,

    addBoard: (boardData) => {
        const newBoard: Board = {
            ...boardData,
            id: crypto.randomUUID(),
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        set((state) => ({ boards: [...state.boards, newBoard] }));
    },

    updateBoard: (id, updates) => {
        set((state) => ({
            boards: state.boards.map((board) =>
                board.id === id
                    ? { ...board, ...updates, updatedAt: new Date() }
                    : board
            ),
        }));
    },

    deleteBoard: (id) => {
        set((state) => ({
            boards: state.boards.filter((board) => board.id !== id),
        }));
    },

    setSelectedBoard: (board) => set({ selectedBoard: board }),

    getBoardById: (id) => {
        const state = get();
        return state.boards.find((board) => board.id === id);
    },

    validateBoard: (board) => {
        const errors: string[] = [];

        // Check for exactly one king per color
        const kings = board.layout.filter((square) => {
            // This would need to check against piece types to see if it's a king
            // For now, we'll assume this validation happens elsewhere
            return false; // Placeholder
        });

        const whiteKings = kings.filter((king) => king.color === 'white');
        const blackKings = kings.filter((king) => king.color === 'black');

        if (whiteKings.length === 0) {
            errors.push('Board must have exactly one white king');
        } else if (whiteKings.length > 1) {
            errors.push('Board must have only one white king');
        }

        if (blackKings.length === 0) {
            errors.push('Board must have exactly one black king');
        } else if (blackKings.length > 1) {
            errors.push('Board must have only one black king');
        }

        return {
            isValid: errors.length === 0,
            errors,
        };
    },
}));
