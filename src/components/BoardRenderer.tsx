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

import React, { useRef, useEffect, useCallback, useMemo, useId } from 'react';

import { Id } from '@/convex/_generated/dataModel';
import { InteractionManager } from '@/lib/interactionLayer';
import { coordsToSquare } from '@/lib/serialization';
import { TintingOptions } from '@/lib/tintingEngine';

import styles from './BoardRenderer.module.css';
import PieceImage from './PieceImage';

export interface BoardRendererProps {
  // Board configuration
  boardSize: { rows: number; cols: number };
  position: Record<string, string>;
  // Piece mapping for images
  squareToPieceTypeId?: Map<string, Id<'piece_types'>>;
  // Piece metadata for carrying objects
  pieceMetadata?: Map<string, { carriedObjects?: string[] }>;
  // King pieces mapping for z-index styling
  squareToIsKing?: Map<string, boolean>;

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
  frameScale?: number;

  // Tinting options
  pieceTinting?: {
    white?: { color: string; options?: TintingOptions };
    black?: { color: string; options?: TintingOptions };
  };

  // Event handlers
  onSquareClick?: (square: string) => void;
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
  pieceMetadata,
  squareToIsKing,
  selectedSquare = null,
  legalMoves = [],
  highlightedSquares = [],
  squareSize = 60,
  darkSquareColor = '#594F4A',
  lightSquareColor = '#E8DCCF',
  highlightColor = '#ffff00',
  legalMoveColor = '#00ff00',
  selectionColor = '#ff0000',
  frameScale = 0.1,
  pieceTinting, // TODO: Implement piece tinting functionality
  onSquareClick,
  onSquareDoubleTap,
  onSquareLongPress,
  onDragStart,
  onDragEnd,
  enableAnimations = true,
}) => {
  // TODO: Implement piece tinting functionality
  if (pieceTinting) {
    console.log('Piece tinting is available but not yet implemented');
  }

  const svgRef = useRef<SVGSVGElement>(null);

  const animationFrameRef = useRef<number | undefined>(undefined);
  const lastRenderTimeRef = useRef<number>(0);

  // Interaction manager for unified pointer handling
  const interactionManagerRef = useRef<InteractionManager | null>(null);

  // Debounce mechanism to prevent duplicate clicks
  const lastClickTimeRef = useRef<number>(0);
  const lastClickSquareRef = useRef<string | null>(null);

  // Debounced click handler to prevent duplicate calls
  const handleDebouncedClick = useCallback(
    (square: string) => {
      const now = Date.now();
      const timeDiff = now - lastClickTimeRef.current;
      const isSameSquare = lastClickSquareRef.current === square;

      // If it's the same square and within 100ms, ignore the duplicate call
      if (isSameSquare && timeDiff < 100) {
        return;
      }

      lastClickTimeRef.current = now;
      lastClickSquareRef.current = square;
      onSquareClick?.(square);
    },
    [onSquareClick]
  );

  // Generate grid cache when board size or colors change
  const gridCache = useMemo(() => {
    const cache: GridCache = {
      squares: new Map(),
      pieces: new Map(),
      highlights: new Map(),
      lastUpdate: Date.now(),
    };

    // Calculate frame border for offset
    const frameBorder = Math.max(squareSize * frameScale, 0);

    for (let row = 0; row < boardSize.rows; row++) {
      for (let col = 0; col < boardSize.cols; col++) {
        const square = coordsToSquare(row, col);
        const x = col * squareSize + frameBorder;
        // Flip the visual y position to match chess orientation
        // Board row 0 (a1) should be at the bottom visually
        const y = (boardSize.rows - 1 - row) * squareSize + frameBorder;
        const isDark = (row + col) % 2 === 1;

        cache.squares.set(square, {
          x,
          y,
          color: isDark ? darkSquareColor : lightSquareColor,
        });
      }
    }

    return cache;
  }, [boardSize, squareSize, frameScale, darkSquareColor, lightSquareColor]);

  // Derive pieces from position
  const piecesEntries = useMemo(() => {
    const entries: Array<
      [string, { pieceTypeId: string; color: 'white' | 'black' | 'neutral' }]
    > = [];
    for (const [square, encoded] of Object.entries(position)) {
      if (encoded && typeof encoded === 'string' && encoded.includes(':')) {
        const [prefix, id] = encoded.split(':');
        if (id) {
          const color =
            prefix === 'w' ? 'white' : prefix === 'b' ? 'black' : 'neutral';
          entries.push([square, { pieceTypeId: id, color }]);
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
        dragThreshold: 24, // tuned for touch-first: prevents accidental drags but keeps dragging responsive
        hoverDelay: 0, // disabled for touch-only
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
        // For mouse, simulate click on pointer end (tap is handled separately for touch)
        onPointerEnd: (event, square) => {
          if (
            !event.isTouch &&
            square &&
            (!event.isDrag || event.dragDistance < 6)
          ) {
            // Only call onSquareClick for mouse events, not touch events
            // Touch events will be handled by onTap
            handleDebouncedClick(square);
          }
        },
        onHover: () => {
          // Disabled for touch-only interface
        },
        onTap: square => {
          if (square) {
            // Only call onSquareClick for touch events
            // Mouse events are handled by onPointerEnd
            // Skip onTap for mouse events to prevent duplicate calls
            // The interaction manager calls both onTap and onPointerEnd for mouse events
            // We only want to handle one of them
            handleDebouncedClick(square);
          }
        },
        ...(onSquareDoubleTap
          ? {
              onDoubleTap: (square: string | null) => {
                if (square) onSquareDoubleTap(square);
              },
            }
          : {}),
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
      const visualRow = Math.floor(relativeY / squareSize);

      // Flip the row to match chess coordinate system
      // Visual row 0 (top) should be board row (boardSize.rows - 1)
      // Visual row (boardSize.rows - 1) (bottom) should be board row 0
      const row = boardSize.rows - 1 - visualRow;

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

  // Mouse-specific handlers removed; unified pointer events are sufficient

  // Touch event handlers for fallback
  // Touch-specific handlers were removed in favor of unified pointer events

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

  // Calculate frame border first
  const frameBorder = Math.max(squareSize * frameScale, 0);

  // Calculate SVG dimensions including frame
  const svgWidth = boardSize.cols * squareSize + frameBorder * 2;
  const svgHeight = boardSize.rows * squareSize + frameBorder * 2;

  // Note: renderPiece function removed as it was unused

  const baseRadius = squareSize * 0.3;
  const boardRadius = Math.max(baseRadius, 0);
  const frameRadius = Math.max(boardRadius + frameBorder, 0);
  const clipPathId = useId();
  const texturePatternId = useId();

  return (
    <div className={styles['boardContainer']}>
      <div
        className={styles['boardFrame']}
        style={{
          borderWidth: `${frameBorder}px`,
          borderStyle: 'solid',
          borderColor: '#3a3636',
          borderRadius: `${frameRadius}px`,
        }}
      >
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
          // Mouse handlers removed; pointer events cover both mouse and touch
          // Rely on unified pointer events; touch handlers not needed and can cause duplicates
          style={{
            cursor: 'pointer',
            userSelect: 'none',
            touchAction: 'none',
            WebkitTouchCallout: 'none',
            overflow: 'visible',
          }}
        >
          {/* Board squares */}
          <defs>
            <clipPath id={clipPathId}>
              <rect
                x={frameBorder}
                y={frameBorder}
                width={svgWidth - frameBorder * 2}
                height={svgHeight - frameBorder * 2}
                rx={boardRadius}
                ry={boardRadius}
              />
            </clipPath>
          </defs>
          <g
            className={styles['boardSquares']}
            clipPath={`url(#${clipPathId})`}
          >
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

          {/* Paper texture layer */}
          <defs>
            <pattern
              id={texturePatternId}
              patternUnits="userSpaceOnUse"
              width="200"
              height="200"
            >
              <image
                href="/assets/felt-paper.jpg"
                x="0"
                y="0"
                width="200"
                height="200"
                preserveAspectRatio="xMidYMid slice"
              />
            </pattern>
          </defs>
          <g
            className={styles['textureLayer']}
            clipPath={`url(#${clipPathId})`}
          >
            <rect
              x="0"
              y="0"
              width={svgWidth}
              height={svgHeight}
              fill={`url(#${texturePatternId})`}
              className={styles['paperTexture']}
            />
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

          {/* Pieces - Non-kings first */}
          <g className={styles['pieces']}>
            {piecesEntries
              .filter(([square]) => !(squareToIsKing?.get(square) || false))
              .map(([square, piece]) => {
                const squareData = gridCache.squares.get(square);
                if (!squareData) return null;

                const centerX = squareData.x + squareSize / 2;
                const centerY = squareData.y + squareSize / 2;
                // Prefer explicit mapping from parent; otherwise use encoded id from entries
                const pieceTypeId =
                  (squareToPieceTypeId?.get(square) as any) ||
                  (piece.pieceTypeId as any);

                // Get carried objects for this piece
                const metadata = pieceMetadata?.get(square);
                const carriedObjects = metadata?.carriedObjects || [];

                // Use PieceImage if we have piece type ID, otherwise fallback to text
                if (pieceTypeId) {
                  return (
                    <g key={`piece-group-${square}`}>
                      {/* Main piece */}
                      <foreignObject
                        key={`piece-${square}`}
                        x={centerX - squareSize * 0.45}
                        y={centerY - squareSize * 0.45}
                        width={squareSize * 0.9}
                        height={squareSize * 0.9}
                        className={styles['chessPiece']}
                        data-square={square}
                        data-piece={pieceTypeId}
                        transform={
                          piece.color === 'black'
                            ? `rotate(180 ${centerX} ${centerY})`
                            : undefined
                        }
                        style={{
                          pointerEvents: 'none',
                          userSelect: 'none',
                          overflow: 'visible',
                        }}
                      >
                        <PieceImage
                          pieceTypeId={pieceTypeId as any}
                          color={piece.color as 'white' | 'black' | 'neutral'}
                        />
                      </foreignObject>

                      {/* Carried objects - render on top of the piece */}
                      {carriedObjects.map((carriedObjectTypeId, index) => {
                        const carriedObjectTypeIdTyped =
                          carriedObjectTypeId as Id<'piece_types'>;
                        const offsetX =
                          (index % 2) * (squareSize * 0.2) - squareSize * 0.1;
                        const offsetY =
                          Math.floor(index / 2) * (squareSize * 0.2) -
                          squareSize * 0.1;

                        return (
                          <foreignObject
                            key={`carried-${square}-${index}`}
                            x={centerX - squareSize * 0.18 + offsetX}
                            y={centerY - squareSize * 0.18 + offsetY}
                            width={squareSize * 0.36}
                            height={squareSize * 0.36}
                            className={styles['carriedObject']}
                            data-square={square}
                            data-carried-object={carriedObjectTypeId}
                            transform={
                              piece.color === 'black'
                                ? `rotate(180 ${centerX} ${centerY})`
                                : undefined
                            }
                            style={{
                              pointerEvents: 'none',
                              userSelect: 'none',
                              overflow: 'visible',
                            }}
                          >
                            <PieceImage
                              pieceTypeId={carriedObjectTypeIdTyped}
                              color="neutral"
                            />
                          </foreignObject>
                        );
                      })}
                    </g>
                  );
                }

                // Fallback to text symbols
                const tintingFilter = undefined as string | undefined;

                return (
                  <g key={`piece-group-${square}`}>
                    {/* Main piece */}
                    <text
                      key={`piece-${square}`}
                      x={centerX}
                      y={centerY}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={squareSize * 0.6}
                      fill={
                        piece.color === 'white'
                          ? '#ffffff'
                          : piece.color === 'black'
                            ? '#000000'
                            : '#666666'
                      }
                      stroke={
                        piece.color === 'white'
                          ? '#000000'
                          : piece.color === 'black'
                            ? '#ffffff'
                            : '#333333'
                      }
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

                    {/* Carried objects for text fallback */}
                    {carriedObjects.map((carriedObjectTypeId, index) => {
                      const offsetX =
                        (index % 2) * (squareSize * 0.2) - squareSize * 0.1;
                      const offsetY =
                        Math.floor(index / 2) * (squareSize * 0.2) -
                        squareSize * 0.1;

                      return (
                        <text
                          key={`carried-${square}-${index}`}
                          x={centerX + offsetX}
                          y={centerY + offsetY}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={squareSize * 0.24} // 40% of main piece size
                          fill={
                            piece.color === 'white'
                              ? '#ffffff'
                              : piece.color === 'black'
                                ? '#000000'
                                : '#666666'
                          }
                          stroke={
                            piece.color === 'white'
                              ? '#000000'
                              : piece.color === 'black'
                                ? '#ffffff'
                                : '#333333'
                          }
                          strokeWidth="0.2"
                          className={styles['carriedObject']}
                          data-square={square}
                          data-carried-object={carriedObjectTypeId}
                          style={{
                            pointerEvents: 'none',
                            userSelect: 'none',
                          }}
                        >
                          {carriedObjectTypeId}
                        </text>
                      );
                    })}
                  </g>
                );
              })}
          </g>

          {/* Kings - rendered last to appear on top */}
          <g className={styles['kings']}>
            {piecesEntries
              .filter(([square]) => squareToIsKing?.get(square) || false)
              .map(([square, piece]) => {
                const squareData = gridCache.squares.get(square);
                if (!squareData) return null;

                const centerX = squareData.x + squareSize / 2;
                const centerY = squareData.y + squareSize / 2;
                // Prefer explicit mapping from parent; otherwise use encoded id from entries
                const pieceTypeId =
                  (squareToPieceTypeId?.get(square) as any) ||
                  (piece.pieceTypeId as any);

                // Get carried objects for this piece
                const metadata = pieceMetadata?.get(square);
                const carriedObjects = metadata?.carriedObjects || [];

                // Use PieceImage if we have piece type ID, otherwise fallback to text
                if (pieceTypeId) {
                  return (
                    <g key={`king-group-${square}`}>
                      {/* Main piece */}
                      <foreignObject
                        key={`king-piece-${square}`}
                        x={centerX - squareSize * 0.45}
                        y={centerY - squareSize * 0.45}
                        width={squareSize * 0.9}
                        height={squareSize * 0.9}
                        className={styles['chessPiece']}
                        data-square={square}
                        data-piece={pieceTypeId}
                        transform={
                          piece.color === 'black'
                            ? `rotate(180 ${centerX} ${centerY})`
                            : undefined
                        }
                        style={{
                          pointerEvents: 'none',
                          userSelect: 'none',
                          overflow: 'visible',
                        }}
                      >
                        <PieceImage
                          pieceTypeId={pieceTypeId as any}
                          color={piece.color as 'white' | 'black' | 'neutral'}
                        />
                      </foreignObject>

                      {/* Carried objects - render on top of the piece */}
                      {carriedObjects.map((carriedObjectTypeId, index) => {
                        const carriedObjectTypeIdTyped =
                          carriedObjectTypeId as Id<'piece_types'>;
                        const offsetX =
                          (index % 2) * (squareSize * 0.2) - squareSize * 0.1;
                        const offsetY =
                          Math.floor(index / 2) * (squareSize * 0.2) -
                          squareSize * 0.1;

                        return (
                          <foreignObject
                            key={`king-carried-${square}-${index}`}
                            x={centerX - squareSize * 0.18 + offsetX}
                            y={centerY - squareSize * 0.18 + offsetY}
                            width={squareSize * 0.36}
                            height={squareSize * 0.36}
                            className={styles['carriedObject']}
                            data-square={square}
                            data-carried-object={carriedObjectTypeId}
                            transform={
                              piece.color === 'black'
                                ? `rotate(180 ${centerX} ${centerY})`
                                : undefined
                            }
                            style={{
                              pointerEvents: 'none',
                              userSelect: 'none',
                              overflow: 'visible',
                            }}
                          >
                            <PieceImage
                              pieceTypeId={carriedObjectTypeIdTyped}
                              color="neutral"
                            />
                          </foreignObject>
                        );
                      })}
                    </g>
                  );
                }

                // Fallback to text symbols
                const tintingFilter = undefined as string | undefined;

                return (
                  <g key={`king-group-${square}`}>
                    {/* Main piece */}
                    <text
                      key={`king-piece-${square}`}
                      x={centerX}
                      y={centerY}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={squareSize * 0.6}
                      fill={
                        piece.color === 'white'
                          ? '#ffffff'
                          : piece.color === 'black'
                            ? '#000000'
                            : '#666666'
                      }
                      stroke={
                        piece.color === 'white'
                          ? '#000000'
                          : piece.color === 'black'
                            ? '#ffffff'
                            : '#333333'
                      }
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

                    {/* Carried objects for text fallback */}
                    {carriedObjects.map((carriedObjectTypeId, index) => {
                      const offsetX =
                        (index % 2) * (squareSize * 0.2) - squareSize * 0.1;
                      const offsetY =
                        Math.floor(index / 2) * (squareSize * 0.2) -
                        squareSize * 0.1;

                      return (
                        <text
                          key={`king-carried-${square}-${index}`}
                          x={centerX + offsetX}
                          y={centerY + offsetY}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={squareSize * 0.24} // 40% of main piece size
                          fill={
                            piece.color === 'white'
                              ? '#ffffff'
                              : piece.color === 'black'
                                ? '#000000'
                                : '#666666'
                          }
                          stroke={
                            piece.color === 'white'
                              ? '#000000'
                              : piece.color === 'black'
                                ? '#ffffff'
                                : '#333333'
                          }
                          strokeWidth="0.2"
                          className={styles['carriedObject']}
                          data-square={square}
                          data-carried-object={carriedObjectTypeId}
                          style={{
                            pointerEvents: 'none',
                            userSelect: 'none',
                          }}
                        >
                          {carriedObjectTypeId}
                        </text>
                      );
                    })}
                  </g>
                );
              })}
          </g>
        </svg>
      </div>
    </div>
  );
};

export default BoardRenderer;
