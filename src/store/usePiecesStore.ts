import { create } from 'zustand';

export interface Piece {
    id: string;
    name: string;
    type: string;
    color: 'white' | 'black';
    movement: {
        pattern: number[][]; // 5x5 grid pattern
        infiniteRays: boolean;
        canJump: boolean;
        firstMove?: number[][];
    };
    artAssetId?: string;
    effects: string[];
    isKing: boolean;
    createdAt: Date;
    updatedAt: Date;
}

interface PiecesState {
    pieces: Piece[];
    selectedPiece: Piece | null;

    // Actions
    addPiece: (piece: Omit<Piece, 'id' | 'createdAt' | 'updatedAt'>) => void;
    updatePiece: (id: string, updates: Partial<Piece>) => void;
    deletePiece: (id: string) => void;
    setSelectedPiece: (piece: Piece | null) => void;
    getPieceById: (id: string) => Piece | undefined;
}

export const usePiecesStore = create<PiecesState>((set, get) => ({
    pieces: [],
    selectedPiece: null,

    addPiece: (pieceData) => {
        const newPiece: Piece = {
            ...pieceData,
            id: crypto.randomUUID(),
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        set((state) => ({ pieces: [...state.pieces, newPiece] }));
    },

    updatePiece: (id, updates) => {
        set((state) => ({
            pieces: state.pieces.map((piece) =>
                piece.id === id
                    ? { ...piece, ...updates, updatedAt: new Date() }
                    : piece
            ),
        }));
    },

    deletePiece: (id) => {
        set((state) => ({
            pieces: state.pieces.filter((piece) => piece.id !== id),
        }));
    },

    setSelectedPiece: (piece) => set({ selectedPiece: piece }),

    getPieceById: (id) => {
        const state = get();
        return state.pieces.find((piece) => piece.id === id);
    },
}));
