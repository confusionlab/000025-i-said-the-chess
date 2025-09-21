/**
 * BoardRenderer: Single SVG board with grid cache, highlights layer, and 60fps loop
 *
 * Features:
 * - Single SVG for optimal performance
 * - Grid cache for efficient re-rendering
 * - Highlights layer for legal moves and selections
 * - 60fps animation loop with requestAnimationFrame
 * - Responsive sizing
 * - Dark/light theme support
 */

'use client';

import React, { useRef, useEffect, useCallback, useMemo } from 'react';

import { Id } from '@/convex/_generated/dataModel';
import { InteractionManager } from '@/lib/interactionLayer';
import { coordsToSquare } from '@/lib/serialization';
import { tintingEngine, TintingOptions } from '@/lib/tintingEngine';

import styles from './BoardRenderer.module.css';
import PieceImage from './PieceImage';

export interface BoardRendererProps {
  // Board configuration
  boardSize: { rows: number; cols: number };
  position: Record<string, string>;
  // Piece mapping for images
  squareToPieceTypeId?: Map<string, Id<'piece_types'>>;

  // Interaction state
  selectedSquare?: string | null;
  legalMoves?: string[];
  highlightedSquares?: string[];

  // Visual configuration
  squareSize?: number;
  darkSquareColor?: string;
  lightSquareColor?: string;
  highlightColor?: string;
  legalMoveColor?: string;
  selectionColor?: string;

  // Tinting options
  pieceTinting?: {
    white?: { color: string; options?: TintingOptions };
    black?: { color: string; options?: TintingOptions };
  };

  // Event handlers
  onSquareClick?: (square: string) => void;
  onSquareHover?: (square: string | null) => void;
  onSquareDoubleTap?: (square: string) => void;
  onSquareLongPress?: (square: string) => void;
  onDragStart?: (square: string) => void;
  onDragEnd?: (square: string) => void;

  // Animation control
  enableAnimations?: boolean;
  animationDuration?: number;
}

interface GridCache {
  squares: Map<string, { x: number; y: number; color: string }>;
  pieces: Map<string, { symbol: string; color: string }>;
  highlights: Map<string, string>;
  lastUpdate: number;
}

const BoardRenderer: React.FC<BoardRendererProps> = ({
  boardSize,
  position,
  squareToPieceTypeId,
  selectedSquare = null,
  legalMoves = [],
  highlightedSquares = [],
  squareSize = 60,
  darkSquareColor = '#b58863',
  lightSquareColor = '#f0d9b5',
  highlightColor = '#ffff00',
  legalMoveColor = '#00ff00',
  selectionColor = '#ff0000',
  pieceTinting,
  onSquareClick,
  onSquareHover,
  onSquareDoubleTap,
  onSquareLongPress,
  onDragStart,
  onDragEnd,
  enableAnimations = true,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  const animationFrameRef = useRef<number | undefined>(undefined);
  const lastRenderTimeRef = useRef<number>(0);

  // Interaction manager for unified pointer handling
  const interactionManagerRef = useRef<InteractionManager | null>(null);

  // Generate grid cache when board size or colors change
  const gridCache = useMemo(() => {
    const cache: GridCache = {
      squares: new Map(),
      pieces: new Map(),
      highlights: new Map(),
      lastUpdate: Date.now(),
    };

    for (let row = 0; row < boardSize.rows; row++) {
      for (let col = 0; col < boardSize.cols; col++) {
        const square = coordsToSquare(row, col);
        const x = col * squareSize;
        const y = row * squareSize;
        const isDark = (row + col) % 2 === 1;

        cache.squares.set(square, {
          x,
          y,
          color: isDark ? darkSquareColor : lightSquareColor,
        });
      }
    }

    return cache;
  }, [boardSize, squareSize, darkSquareColor, lightSquareColor]);

  // Derive pieces from position
  const piecesEntries = useMemo(() => {
    const entries: Array<
      [string, { pieceTypeId: string; color: 'white' | 'black' }]
    > = [];
    for (const [square, encoded] of Object.entries(position)) {
      if (encoded && typeof encoded === 'string' && encoded.includes(':')) {
        const [prefix, id] = encoded.split(':');
        if (id) {
          entries.push([
            square,
            { pieceTypeId: id, color: prefix === 'w' ? 'white' : 'black' },
          ]);
        }
      }
    }
    return entries;
  }, [position]);

  // Derive highlights from props
  const highlightsEntries = useMemo(() => {
    const map = new Map<string, string>();
    if (selectedSquare) {
      map.set(selectedSquare, selectionColor);
    }
    legalMoves.forEach(square => {
      if (!map.has(square)) map.set(square, legalMoveColor);
    });
    highlightedSquares.forEach(square => {
      map.set(square, highlightColor);
    });
    return Array.from(map.entries());
  }, [
    selectedSquare,
    legalMoves,
    highlightedSquares,
    selectionColor,
    legalMoveColor,
    highlightColor,
  ]);

  // Initialize interaction manager
  useEffect(() => {
    if (!interactionManagerRef.current) {
      interactionManagerRef.current = new InteractionManager({
        dragThreshold: 20, // increased to tolerate small mouse motion
        hoverDelay: 0, // immediate hover
        doubleTapDelay: 300,
        doubleTapThreshold: 20,
        longPressDelay: 500,
        longPressThreshold: 12,
      });

      interactionManagerRef.current.setCallbacks({
        onPointerStart: () => {
          // Handle pointer start
        },
        onPointerMove: () => {
          // Handle pointer move
        },
        onPointerEnd: (event, square) => {
          if (!event.isDrag && square) {
            onSquareClick?.(square);
          }
        },
        onHover: square => {
          onSquareHover?.(square);
        },
        onDoubleTap: square => {
          if (square) {
            onSquareDoubleTap?.(square);
          }
        },
        onLongPress: square => {
          if (square) {
            onSquareLongPress?.(square);
          }
        },
        onDragStart: (_event, square) => {
          if (square) {
            onDragStart?.(square);
          }
        },
        onDragEnd: (_event, square) => {
          if (square) {
            onDragEnd?.(square);
          }
        },
      });
    }

    return () => {
      interactionManagerRef.current?.cleanup();
    };
  }, [
    onSquareClick,
    onSquareHover,
    onSquareDoubleTap,
    onSquareLongPress,
    onDragStart,
    onDragEnd,
  ]);

  // Get square from coordinates
  const getSquareFromCoords = useCallback(
    (x: number, y: number): string | null => {
      const svg = svgRef.current;
      if (!svg) return null;

      const rect = svg.getBoundingClientRect();
      const relativeX = x - rect.left;
      const relativeY = y - rect.top;

      const col = Math.floor(relativeX / squareSize);
      const row = Math.floor(relativeY / squareSize);

      if (
        row >= 0 &&
        row < boardSize.rows &&
        col >= 0 &&
        col < boardSize.cols
      ) {
        return coordsToSquare(row, col);
      }
      return null;
    },
    [squareSize, boardSize]
  );

  // Handle pointer events
  const handlePointerStart = useCallback(
    (event: React.PointerEvent) => {
      event.preventDefault();
      const square = getSquareFromCoords(event.clientX, event.clientY);
      interactionManagerRef.current?.handlePointerStart(event, square);
    },
    [getSquareFromCoords]
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent) => {
      event.preventDefault();
      const square = getSquareFromCoords(event.clientX, event.clientY);
      interactionManagerRef.current?.handlePointerMove(event, square);
    },
    [getSquareFromCoords]
  );

  const handlePointerEnd = useCallback(
    (event: React.PointerEvent) => {
      event.preventDefault();
      const square = getSquareFromCoords(event.clientX, event.clientY);
      interactionManagerRef.current?.handlePointerEnd(event, square);
    },
    [getSquareFromCoords]
  );

  const handlePointerCancel = useCallback(
    (event: React.PointerEvent) => {
      event.preventDefault();
      const square = getSquareFromCoords(event.clientX, event.clientY);
      interactionManagerRef.current?.handlePointerCancel(event, square);
    },
    [getSquareFromCoords]
  );

  // Mouse event handlers for fallback
  const handleMouseDown = useCallback(
    (event: React.MouseEvent) => {
      const square = getSquareFromCoords(event.clientX, event.clientY);
      interactionManagerRef.current?.handlePointerStart(event, square);
    },
    [getSquareFromCoords]
  );

  const handleMouseMove = useCallback(
    (event: React.MouseEvent) => {
      const square = getSquareFromCoords(event.clientX, event.clientY);
      interactionManagerRef.current?.handlePointerMove(event, square);
    },
    [getSquareFromCoords]
  );

  const handleMouseUp = useCallback(
    (event: React.MouseEvent) => {
      const square = getSquareFromCoords(event.clientX, event.clientY);
      interactionManagerRef.current?.handlePointerEnd(event, square);
    },
    [getSquareFromCoords]
  );

  // Touch event handlers for fallback
  const handleTouchStart = useCallback(
    (event: React.TouchEvent) => {
      event.preventDefault();
      const touch = event.touches[0];
      if (touch) {
        const square = getSquareFromCoords(touch.clientX, touch.clientY);
        interactionManagerRef.current?.handlePointerStart(event, square);
      }
    },
    [getSquareFromCoords]
  );

  const handleTouchMove = useCallback(
    (event: React.TouchEvent) => {
      event.preventDefault();
      const touch = event.touches[0];
      if (touch) {
        const square = getSquareFromCoords(touch.clientX, touch.clientY);
        interactionManagerRef.current?.handlePointerMove(event, square);
      }
    },
    [getSquareFromCoords]
  );

  const handleTouchEnd = useCallback(
    (event: React.TouchEvent) => {
      event.preventDefault();
      const touch = event.changedTouches[0];
      if (touch) {
        const square = getSquareFromCoords(touch.clientX, touch.clientY);
        interactionManagerRef.current?.handlePointerEnd(event, square);
      }
    },
    [getSquareFromCoords]
  );

  const handleTouchCancel = useCallback(
    (event: React.TouchEvent) => {
      event.preventDefault();
      const touch = event.changedTouches[0];
      if (touch) {
        const square = getSquareFromCoords(touch.clientX, touch.clientY);
        interactionManagerRef.current?.handlePointerCancel(event, square);
      }
    },
    [getSquareFromCoords]
  );

  // 60fps render loop
  const renderFrame = useCallback(
    (timestamp: number) => {
      const deltaTime = timestamp - lastRenderTimeRef.current;

      // Target 60fps (16.67ms per frame)
      if (deltaTime >= 16.67) {
        // Force re-render by updating a dummy state or using a ref
        // Since we're using refs for caching, we can trigger re-render by updating DOM directly
        lastRenderTimeRef.current = timestamp;
      }

      if (enableAnimations) {
        animationFrameRef.current = requestAnimationFrame(renderFrame);
      }
    },
    [enableAnimations]
  );

  // Start/stop animation loop
  useEffect(() => {
    if (enableAnimations) {
      animationFrameRef.current = requestAnimationFrame(renderFrame);
    } else {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [enableAnimations, renderFrame]);

  // Calculate SVG dimensions
  const svgWidth = boardSize.cols * squareSize;
  const svgHeight = boardSize.rows * squareSize;

  // Render pieces with proper symbols and tinting
  const renderPiece = (piece: string, color: string) => {
    const pieceMap: Record<string, string> = {
      K: '♔',
      Q: '♕',
      R: '♖',
      B: '♗',
      N: '♘',
      P: '♙',
      k: '♚',
      q: '♛',
      r: '♜',
      b: '♝',
      n: '♞',
      p: '♟',
    };

    const symbol = pieceMap[piece] || piece;

    // Apply tinting if configured
    let tintingFilter = '';
    if (pieceTinting) {
      const tintingConfig =
        color === 'white' ? pieceTinting.white : pieceTinting.black;
      if (tintingConfig?.color) {
        tintingFilter = tintingEngine.generateCSSFilter(
          tintingConfig.color,
          tintingConfig.options || {}
        );
      }
    }

    return { symbol, tintingFilter };
  };

  return (
    <div className={styles['boardContainer']}>
      <svg
        ref={svgRef}
        width={svgWidth}
        height={svgHeight}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className={styles['chessBoard']}
        onPointerDown={handlePointerStart}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerCancel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        style={{
          cursor: 'pointer',
          userSelect: 'none',
          touchAction: 'none',
          WebkitTouchCallout: 'none',
        }}
      >
        {/* Board squares */}
        <g className={styles['boardSquares']}>
          {Array.from(gridCache.squares.entries()).map(([square, data]) => (
            <rect
              key={square}
              x={data.x}
              y={data.y}
              width={squareSize}
              height={squareSize}
              fill={data.color}
              stroke="none"
              className={styles['boardSquare']}
              data-square={square}
            />
          ))}
        </g>

        {/* Highlight layer */}
        <g className={styles['highlights']}>
          {highlightsEntries.map(([square, color]) => {
            const squareData = gridCache.squares.get(square);
            if (!squareData) return null;

            return (
              <rect
                key={`highlight-${square}`}
                x={squareData.x}
                y={squareData.y}
                width={squareSize}
                height={squareSize}
                fill={color}
                fillOpacity={0.3}
                stroke={color}
                strokeWidth={2}
                className={styles['squareHighlight']}
                data-square={square}
              />
            );
          })}
        </g>

        {/* Pieces */}
        <g className={styles['pieces']}>
          {piecesEntries.map(([square, piece]) => {
            const squareData = gridCache.squares.get(square);
            if (!squareData) return null;

            const centerX = squareData.x + squareSize / 2;
            const centerY = squareData.y + squareSize / 2;
            // Prefer explicit mapping from parent; otherwise use encoded id from entries
            const pieceTypeId =
              (squareToPieceTypeId?.get(square) as any) ||
              (piece.pieceTypeId as any);

            // Use PieceImage if we have piece type ID, otherwise fallback to text
            if (pieceTypeId) {
              return (
                <foreignObject
                  key={`piece-${square}`}
                  x={centerX - squareSize * 0.3}
                  y={centerY - squareSize * 0.3}
                  width={squareSize * 0.6}
                  height={squareSize * 0.6}
                  className={styles['chessPiece']}
                  data-square={square}
                  data-piece={pieceTypeId}
                  style={{
                    pointerEvents: 'none',
                    userSelect: 'none',
                  }}
                >
                  <div className="w-full h-full flex items-center justify-center">
                    <PieceImage
                      pieceTypeId={pieceTypeId as any}
                      color={piece.color as 'white' | 'black'}
                      size="large"
                    />
                  </div>
                </foreignObject>
              );
            }

            // Fallback to text symbols
            const tintingFilter = undefined as string | undefined;

            return (
              <text
                key={`piece-${square}`}
                x={centerX}
                y={centerY}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={squareSize * 0.6}
                fill={piece.color === 'white' ? '#ffffff' : '#000000'}
                stroke={piece.color === 'white' ? '#000000' : '#ffffff'}
                strokeWidth="0.5"
                className={styles['chessPiece']}
                data-square={square}
                data-piece={pieceTypeId || ''}
                style={{
                  pointerEvents: 'none',
                  userSelect: 'none',
                  filter: tintingFilter || undefined,
                }}
              >
                {pieceTypeId}
              </text>
            );
          })}
        </g>

        {/* Coordinate labels (optional) */}
        <g className={styles['coordinates']} opacity={0.7}>
          {/* File labels (a-h) */}
          {Array.from({ length: boardSize.cols }, (_, col) => (
            <text
              key={`file-${col}`}
              x={col * squareSize + squareSize / 2}
              y={svgHeight - 5}
              textAnchor="middle"
              fontSize={12}
              fill="currentColor"
              className={styles['coordinateLabel']}
            >
              {String.fromCharCode(97 + col)}
            </text>
          ))}

          {/* Rank labels (1-8) */}
          {Array.from({ length: boardSize.rows }, (_, row) => (
            <text
              key={`rank-${row}`}
              x={5}
              y={row * squareSize + squareSize / 2}
              dominantBaseline="central"
              fontSize={12}
              fill="currentColor"
              className={styles['coordinateLabel']}
            >
              {boardSize.rows - row}
            </text>
          ))}
        </g>
      </svg>
    </div>
  );
};

export default BoardRenderer;
