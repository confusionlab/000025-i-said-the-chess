import { create } from 'zustand';

interface GameState {
    // Game state
    currentPlayer: 'white' | 'black';
    gameStatus: 'playing' | 'check' | 'checkmate' | 'stalemate';
    selectedSquare: string | null;
    legalMoves: string[];

    // Actions
    setCurrentPlayer: (player: 'white' | 'black') => void;
    setGameStatus: (status: 'playing' | 'check' | 'checkmate' | 'stalemate') => void;
    setSelectedSquare: (square: string | null) => void;
    setLegalMoves: (moves: string[]) => void;
    resetGame: () => void;
}

export const useGameStore = create<GameState>((set) => ({
    // Initial state
    currentPlayer: 'white',
    gameStatus: 'playing',
    selectedSquare: null,
    legalMoves: [],

    // Actions
    setCurrentPlayer: (player) => set({ currentPlayer: player }),
    setGameStatus: (status) => set({ gameStatus: status }),
    setSelectedSquare: (square) => set({ selectedSquare: square }),
    setLegalMoves: (moves) => set({ legalMoves: moves }),
    resetGame: () => set({
        currentPlayer: 'white',
        gameStatus: 'playing',
        selectedSquare: null,
        legalMoves: [],
    }),
}));
