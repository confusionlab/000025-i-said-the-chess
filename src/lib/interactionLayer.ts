/**
 * Interaction Layer: Pointer unification, drag thresholds, hover-intent, debounce double-taps
 *
 * Features:
 * - Unified pointer events for mouse and touch
 * - Drag thresholds to prevent accidental drags
 * - Hover-intent detection for desktop
 * - Debounced double-tap handling
 * - Touch gesture support
 */

export interface PointerEvent {
  type: 'start' | 'move' | 'end' | 'cancel';
  x: number;
  y: number;
  button?: number;
  touches?: number;
  timestamp: number;
  isTouch: boolean;
  isDrag: boolean;
  dragDistance: number;
}

export interface InteractionConfig {
  dragThreshold: number; // Minimum distance to start a drag
  hoverDelay: number; // Delay before hover is considered intentional
  doubleTapDelay: number; // Maximum time between taps for double-tap
  doubleTapThreshold: number; // Maximum distance between taps for double-tap
  longPressDelay: number; // Time to hold for long press
  longPressThreshold: number; // Maximum movement for long press
}

export interface InteractionState {
  isDragging: boolean;
  dragStartPos: { x: number; y: number } | null;
  hoverTimeout: number | null;
  lastTap: { x: number; y: number; timestamp: number } | null;
  longPressTimeout: number | null;
  currentHover: string | null;
  tapTimeout: number | null;
  lastTouchEndTime: number | null;
}

export class InteractionManager {
  private config: InteractionConfig;
  private state: InteractionState;
  private callbacks: {
    onPointerStart?: (event: PointerEvent, square: string | null) => void;
    onPointerMove?: (event: PointerEvent, square: string | null) => void;
    onPointerEnd?: (event: PointerEvent, square: string | null) => void;
    onHover?: (square: string | null) => void;
    onTap?: (square: string | null) => void;
    onDoubleTap?: (square: string | null) => void;
    onLongPress?: (square: string | null) => void;
    onDragStart?: (event: PointerEvent, square: string | null) => void;
    onDrag?: (event: PointerEvent, square: string | null) => void;
    onDragEnd?: (event: PointerEvent, square: string | null) => void;
  };

  constructor(config: Partial<InteractionConfig> = {}) {
    this.config = {
      dragThreshold: 8,
      hoverDelay: 300,
      doubleTapDelay: 300,
      doubleTapThreshold: 20,
      longPressDelay: 500,
      longPressThreshold: 10,
      ...config,
    };

    this.state = {
      isDragging: false,
      dragStartPos: null,
      hoverTimeout: null,
      lastTap: null,
      longPressTimeout: null,
      currentHover: null,
      tapTimeout: null,
      lastTouchEndTime: null,
    };

    this.callbacks = {};
  }

  setCallbacks(callbacks: typeof this.callbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  handlePointerStart = (
    event: React.PointerEvent | React.MouseEvent | React.TouchEvent,
    square: string | null
  ) => {
    const pointerEvent = this.createPointerEvent(event, 'start');

    // Clear any existing hover timeout
    if (this.state.hoverTimeout) {
      clearTimeout(this.state.hoverTimeout);
      this.state.hoverTimeout = null;
    }

    // Set up drag detection
    this.state.dragStartPos = { x: pointerEvent.x, y: pointerEvent.y };
    this.state.isDragging = false;

    // Set up long press detection
    this.state.longPressTimeout = window.setTimeout(() => {
      if (
        !this.state.isDragging &&
        this.state.dragStartPos &&
        this.config.longPressThreshold >
          this.getDistance(this.state.dragStartPos, pointerEvent)
      ) {
        this.callbacks.onLongPress?.(square);
      }
    }, this.config.longPressDelay);

    // Set up hover intent for mouse events
    if (!pointerEvent.isTouch) {
      this.state.hoverTimeout = window.setTimeout(() => {
        this.state.currentHover = square;
        this.callbacks.onHover?.(square);
      }, this.config.hoverDelay);
    }

    this.callbacks.onPointerStart?.(pointerEvent, square);
  };

  handlePointerMove = (
    event: React.PointerEvent | React.MouseEvent | React.TouchEvent,
    square: string | null
  ) => {
    const pointerEvent = this.createPointerEvent(event, 'move');

    // Check for drag start
    if (this.state.dragStartPos && !this.state.isDragging) {
      const distance = this.getDistance(this.state.dragStartPos, pointerEvent);

      if (distance >= this.config.dragThreshold) {
        this.state.isDragging = true;

        // Clear long press timeout since we're dragging
        if (this.state.longPressTimeout) {
          clearTimeout(this.state.longPressTimeout);
          this.state.longPressTimeout = null;
        }

        this.callbacks.onDragStart?.(pointerEvent, square);
      }
    }

    // Update drag state
    if (this.state.isDragging) {
      pointerEvent.isDrag = true;
      pointerEvent.dragDistance = this.state.dragStartPos
        ? this.getDistance(this.state.dragStartPos, pointerEvent)
        : 0;

      this.callbacks.onDrag?.(pointerEvent, square);
    }

    // Update hover for mouse events
    if (!pointerEvent.isTouch && this.state.currentHover !== square) {
      // Clear existing hover timeout
      if (this.state.hoverTimeout) {
        clearTimeout(this.state.hoverTimeout);
      }

      // Set new hover timeout
      this.state.hoverTimeout = window.setTimeout(() => {
        this.state.currentHover = square;
        this.callbacks.onHover?.(square);
      }, this.config.hoverDelay);
    }

    this.callbacks.onPointerMove?.(pointerEvent, square);
  };

  handlePointerEnd = (
    event: React.PointerEvent | React.MouseEvent | React.TouchEvent,
    square: string | null
  ) => {
    const pointerEvent = this.createPointerEvent(event, 'end');

    // Clear timeouts
    if (this.state.hoverTimeout) {
      clearTimeout(this.state.hoverTimeout);
      this.state.hoverTimeout = null;
    }

    if (this.state.longPressTimeout) {
      clearTimeout(this.state.longPressTimeout);
      this.state.longPressTimeout = null;
    }

    // Handle tap / double-tap for touch
    if (pointerEvent.isTouch) {
      const movedDistance = this.state.dragStartPos
        ? this.getDistance(this.state.dragStartPos, pointerEvent)
        : 0;

      const isTapCandidate =
        !this.state.isDragging &&
        movedDistance <= this.config.longPressThreshold;

      if (isTapCandidate) {
        // If no double-tap handler is provided, fire onTap immediately
        if (!this.callbacks.onDoubleTap) {
          this.callbacks.onTap?.(square);
        } else {
          // Double-tap check
          if (this.state.lastTap) {
            const timeDiff =
              pointerEvent.timestamp - this.state.lastTap.timestamp;
            const distance = this.getDistance(this.state.lastTap, pointerEvent);

            if (
              timeDiff <= this.config.doubleTapDelay &&
              distance <= this.config.doubleTapThreshold
            ) {
              if (this.state.tapTimeout) {
                clearTimeout(this.state.tapTimeout);
                this.state.tapTimeout = null;
              }
              this.callbacks.onDoubleTap?.(square);
              this.state.lastTap = null; // consume taps
              // Do not call onPointerEnd in double-tap case
              // Drag state will be reset below
              this.state.isDragging = false;
              this.state.dragStartPos = null;
              return;
            }
          }

          // Schedule single tap after the double-tap window
          if (this.state.tapTimeout) {
            clearTimeout(this.state.tapTimeout);
            this.state.tapTimeout = null;
          }
          this.state.lastTap = {
            x: pointerEvent.x,
            y: pointerEvent.y,
            timestamp: pointerEvent.timestamp,
          };
          this.state.tapTimeout = window.setTimeout(() => {
            this.callbacks.onTap?.(square);
            this.state.tapTimeout = null;
            this.state.lastTap = null;
          }, this.config.doubleTapDelay);
        }
      }
      // Mark the time of the last touch end to suppress subsequent mouse compatibility events
      this.state.lastTouchEndTime = pointerEvent.timestamp;
    } else {
      // Mouse: treat a quick press-release without drag as a tap
      const movedDistance = this.state.dragStartPos
        ? this.getDistance(this.state.dragStartPos, pointerEvent)
        : 0;
      const isTapCandidate =
        !this.state.isDragging &&
        movedDistance <= this.config.longPressThreshold;
      const recentTouch =
        this.state.lastTouchEndTime !== null &&
        pointerEvent.timestamp - this.state.lastTouchEndTime < 400; // suppress ghost mouse after touch

      if (isTapCandidate && !recentTouch) {
        this.callbacks.onTap?.(square);
      }
    }

    // Handle drag end
    if (this.state.isDragging) {
      pointerEvent.isDrag = true;
      pointerEvent.dragDistance = this.state.dragStartPos
        ? this.getDistance(this.state.dragStartPos, pointerEvent)
        : 0;

      this.callbacks.onDragEnd?.(pointerEvent, square);
    }

    // Reset drag state
    this.state.isDragging = false;
    this.state.dragStartPos = null;

    this.callbacks.onPointerEnd?.(pointerEvent, square);
  };

  handlePointerCancel = (
    event: React.PointerEvent | React.MouseEvent | React.TouchEvent,
    square: string | null
  ) => {
    const pointerEvent = this.createPointerEvent(event, 'cancel');

    // Clear all timeouts
    if (this.state.hoverTimeout) {
      clearTimeout(this.state.hoverTimeout);
      this.state.hoverTimeout = null;
    }

    if (this.state.longPressTimeout) {
      clearTimeout(this.state.longPressTimeout);
      this.state.longPressTimeout = null;
    }

    // Reset drag state
    this.state.isDragging = false;
    this.state.dragStartPos = null;

    this.callbacks.onPointerEnd?.(pointerEvent, square);
  };

  private createPointerEvent(
    event: React.PointerEvent | React.MouseEvent | React.TouchEvent,
    type: PointerEvent['type']
  ): PointerEvent {
    let isTouch = false;
    // Prefer pointerType when available, fallback to TouchEvent detection
    if ('pointerType' in (event as any)) {
      const pe = event as unknown as React.PointerEvent;
      isTouch = (pe as any).pointerType === 'touch';
    } else if ('touches' in (event as any)) {
      isTouch = true;
    }
    let x = 0,
      y = 0;
    let touches = 0;

    if ('touches' in (event as any)) {
      const touchEvent = event as React.TouchEvent;
      const touch = touchEvent.touches[0] || touchEvent.changedTouches[0];
      if (touch) {
        x = touch.clientX;
        y = touch.clientY;
      }
      touches = touchEvent.touches.length;
    } else {
      const mouseEvent = event as React.MouseEvent;
      x = mouseEvent.clientX;
      y = mouseEvent.clientY;
    }

    return {
      type,
      x,
      y,
      button: 'button' in event ? event.button : 0,
      touches,
      timestamp: Date.now(),
      isTouch,
      isDrag: false,
      dragDistance: 0,
    };
  }

  private getDistance(
    pos1: { x: number; y: number },
    pos2: { x: number; y: number }
  ): number {
    const dx = pos2.x - pos1.x;
    const dy = pos2.y - pos1.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  cleanup() {
    if (this.state.hoverTimeout) {
      clearTimeout(this.state.hoverTimeout);
    }
    if (this.state.longPressTimeout) {
      clearTimeout(this.state.longPressTimeout);
    }
    if (this.state.tapTimeout) {
      clearTimeout(this.state.tapTimeout);
    }
  }
}
