# I Said The Chess

A customizable chess app where you can create custom pieces, design unique boards, and play with your own rules.

## Features

- **Custom Pieces**: Create pieces with unique movement patterns, special abilities, and custom artwork
- **Custom Boards**: Design boards of any size with custom piece arrangements
- **Modern UI**: Built with Next.js, TypeScript, and Tailwind CSS
- **Smooth Animations**: Powered by GSAP for fluid piece movements
- **State Management**: Zustand for clean, predictable state management
- **Real-time Database**: Convex for data persistence and real-time updates

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS
- **Animations**: GSAP
- **State Management**: Zustand
- **Backend**: Convex
- **Package Manager**: pnpm

## Getting Started

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Set up Convex (when ready):

   ```bash
   npx convex dev
   ```

3. Run the development server:

   ```bash
   pnpm dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/                    # Next.js app router pages
│   ├── play/              # Game play interface
│   ├── pieces/            # Pieces library
│   └── boards/            # Boards library
├── components/            # Reusable UI components
├── lib/                   # Utility functions
└── store/                 # Zustand stores
    ├── useGameStore.ts    # Game state management
    ├── usePiecesStore.ts  # Pieces management
    └── useBoardsStore.ts  # Boards management

convex/
├── schema.ts              # Database schema
├── pieces.ts              # Pieces API
└── boards.ts              # Boards API
```

## Development

This project follows the architecture outlined in the PRD:

- **Domain layers**: Rules Engine, Game Core State, Renderer, Persistence
- **Unidirectional data flow**: UI intent → validation → move → state update → render
- **Modular effects system**: Event-driven effects for special piece behaviors

## License

Private project - All rights reserved
