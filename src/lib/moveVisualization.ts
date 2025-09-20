/**
 * Move Visualization: Empty-square dots, capture rings, invalid-move shake
 *
 * Features:
 * - Empty-square dots for legal moves
 * - Capture rings for capture moves
 * - Invalid-move shake animation
 * - Smooth move animations
 * - Visual feedback for different move types
 */

export interface MoveVisualizationConfig {
  // Animation durations
  moveDuration: number;
  captureDuration: number;
  shakeDuration: number;
  highlightDuration: number;

  // Visual styles
  legalMoveDotColor: string;
  legalMoveDotSize: number;
  captureRingColor: string;
  captureRingThickness: number;
  invalidMoveShakeIntensity: number;

  // Timing
  debounceDelay: number;
}

export interface MoveVisualizationState {
  isAnimating: boolean;
  currentAnimation: string | null;
  shakeTarget: string | null;
  highlightTargets: Set<string>;
  lastMoveTimestamp: number;
}

export interface MoveType {
  type: 'legal' | 'capture' | 'invalid' | 'check' | 'checkmate';
  from: string;
  to: string;
  piece: string;
  capturedPiece?: string;
}

export class MoveVisualizationManager {
  private config: MoveVisualizationConfig;
  private state: MoveVisualizationState;
  private animationFrame: number | null = null;
  private shakeTimeout: number | null = null;

  constructor(config: Partial<MoveVisualizationConfig> = {}) {
    this.config = {
      moveDuration: 200,
      captureDuration: 300,
      shakeDuration: 150,
      highlightDuration: 500,
      legalMoveDotColor: '#4ade80',
      legalMoveDotSize: 8,
      captureRingColor: '#ef4444',
      captureRingThickness: 3,
      invalidMoveShakeIntensity: 4,
      debounceDelay: 100,
      ...config,
    };

    this.state = {
      isAnimating: false,
      currentAnimation: null,
      shakeTarget: null,
      highlightTargets: new Set(),
      lastMoveTimestamp: 0,
    };
  }

  /**
   * Show legal move dots for empty squares
   */
  showLegalMoves(legalMoves: string[], captureMoves: string[] = []): void {
    this.clearHighlights();

    legalMoves.forEach(square => {
      if (!captureMoves.includes(square)) {
        this.addLegalMoveDot(square);
      }
    });

    captureMoves.forEach(square => {
      this.addCaptureRing(square);
    });
  }

  /**
   * Clear all move visualizations
   */
  clearHighlights(): void {
    this.state.highlightTargets.clear();

    // Remove existing visual elements
    const existingDots = document.querySelectorAll('.legal-move-dot');
    const existingRings = document.querySelectorAll('.capture-ring');

    existingDots.forEach(dot => dot.remove());
    existingRings.forEach(ring => ring.remove());
  }

  /**
   * Add a legal move dot to an empty square
   */
  private addLegalMoveDot(square: string): void {
    const squareElement = document.querySelector(`[data-square="${square}"]`);
    if (!squareElement) return;

    const rect = squareElement.getBoundingClientRect();
    const parentSvg = squareElement.closest('svg');
    if (!parentSvg) return;

    const svgRect = parentSvg.getBoundingClientRect();
    const x = rect.left - svgRect.left + rect.width / 2;
    const y = rect.top - svgRect.top + rect.height / 2;

    const dot = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'circle'
    );
    dot.setAttribute('class', 'legal-move-dot');
    dot.setAttribute('cx', x.toString());
    dot.setAttribute('cy', y.toString());
    dot.setAttribute('r', this.config.legalMoveDotSize.toString());
    dot.setAttribute('fill', this.config.legalMoveDotColor);
    dot.setAttribute('opacity', '0.8');
    dot.setAttribute('data-square', square);

    // Add animation
    dot.style.transition = `opacity ${this.config.highlightDuration}ms ease-in-out`;

    parentSvg.appendChild(dot);
    this.state.highlightTargets.add(square);

    // Animate in
    requestAnimationFrame(() => {
      dot.style.opacity = '0.8';
    });
  }

  /**
   * Add a capture ring around a square with a piece
   */
  private addCaptureRing(square: string): void {
    const squareElement = document.querySelector(`[data-square="${square}"]`);
    if (!squareElement) return;

    const rect = squareElement.getBoundingClientRect();
    const parentSvg = squareElement.closest('svg');
    if (!parentSvg) return;

    const svgRect = parentSvg.getBoundingClientRect();
    const x = rect.left - svgRect.left + rect.width / 2;
    const y = rect.top - svgRect.top + rect.height / 2;
    const radius = rect.width / 2 - this.config.captureRingThickness / 2;

    const ring = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'circle'
    );
    ring.setAttribute('class', 'capture-ring');
    ring.setAttribute('cx', x.toString());
    ring.setAttribute('cy', y.toString());
    ring.setAttribute('r', radius.toString());
    ring.setAttribute('fill', 'none');
    ring.setAttribute('stroke', this.config.captureRingColor);
    ring.setAttribute(
      'stroke-width',
      this.config.captureRingThickness.toString()
    );
    ring.setAttribute('opacity', '0');
    ring.setAttribute('data-square', square);

    // Add pulsing animation
    ring.style.transition = `opacity ${this.config.highlightDuration}ms ease-in-out`;

    parentSvg.appendChild(ring);
    this.state.highlightTargets.add(square);

    // Animate in with pulse
    requestAnimationFrame(() => {
      ring.style.opacity = '0.8';
      this.addPulseAnimation(ring);
    });
  }

  /**
   * Add pulsing animation to an element
   */
  private addPulseAnimation(element: SVGElement): void {
    const keyframes = [
      { opacity: 0.8, transform: 'scale(1)' },
      { opacity: 0.4, transform: 'scale(1.1)' },
      { opacity: 0.8, transform: 'scale(1)' },
    ];

    const animation = element.animate(keyframes, {
      duration: 1000,
      iterations: Infinity,
      easing: 'ease-in-out',
    });

    // Store animation reference for cleanup
    (element as SVGElement & { _pulseAnimation?: Animation })._pulseAnimation =
      animation;
  }

  /**
   * Show invalid move shake animation
   */
  showInvalidMoveShake(square: string): void {
    // Debounce rapid invalid moves
    const now = Date.now();
    if (now - this.state.lastMoveTimestamp < this.config.debounceDelay) {
      return;
    }
    this.state.lastMoveTimestamp = now;

    const squareElement = document.querySelector(`[data-square="${square}"]`);
    if (!squareElement) return;

    this.state.shakeTarget = square;

    // Add shake class
    squareElement.classList.add('invalid-move-shake');

    // Remove shake class after animation
    this.shakeTimeout = window.setTimeout(() => {
      squareElement.classList.remove('invalid-move-shake');
      this.state.shakeTarget = null;
    }, this.config.shakeDuration);
  }

  /**
   * Animate a piece move
   */
  animateMove(
    from: string,
    to: string,
    piece: string,
    isCapture: boolean = false
  ): Promise<void> {
    return new Promise(resolve => {
      const fromElement = document.querySelector(`[data-square="${from}"]`);
      const toElement = document.querySelector(`[data-square="${to}"]`);
      const pieceElement = document.querySelector(
        `[data-piece="${piece}"][data-square="${from}"]`
      );

      if (!fromElement || !toElement || !pieceElement) {
        resolve();
        return;
      }

      const fromRect = fromElement.getBoundingClientRect();
      const toRect = toElement.getBoundingClientRect();
      const parentSvg = fromElement.closest('svg');
      if (!parentSvg) {
        resolve();
        return;
      }

      const svgRect = parentSvg.getBoundingClientRect();
      const fromX = fromRect.left - svgRect.left + fromRect.width / 2;
      const fromY = fromRect.top - svgRect.top + fromRect.height / 2;
      const toX = toRect.left - svgRect.left + toRect.width / 2;
      const toY = toRect.top - svgRect.top + toRect.height / 2;

      // Create animated piece clone
      const animatedPiece = pieceElement.cloneNode(true) as SVGElement;
      animatedPiece.setAttribute('class', 'animated-piece');
      animatedPiece.style.position = 'absolute';
      animatedPiece.style.pointerEvents = 'none';
      animatedPiece.style.zIndex = '1000';
      parentSvg.appendChild(animatedPiece);

      // Set initial position
      animatedPiece.setAttribute('x', fromX.toString());
      animatedPiece.setAttribute('y', fromY.toString());

      // Hide original piece temporarily
      pieceElement.style.opacity = '0';

      // Animate to destination
      const duration = isCapture
        ? this.config.captureDuration
        : this.config.moveDuration;
      const startTime = performance.now();

      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Easing function (ease-out)
        const easeProgress = 1 - Math.pow(1 - progress, 3);

        const currentX = fromX + (toX - fromX) * easeProgress;
        const currentY = fromY + (toY - fromY) * easeProgress;

        animatedPiece.setAttribute('x', currentX.toString());
        animatedPiece.setAttribute('y', currentY.toString());

        if (progress < 1) {
          this.animationFrame = requestAnimationFrame(animate);
        } else {
          // Animation complete
          pieceElement.style.opacity = '1';
          animatedPiece.remove();
          this.state.isAnimating = false;
          this.state.currentAnimation = null;
          resolve();
        }
      };

      this.state.isAnimating = true;
      this.state.currentAnimation = `move-${from}-${to}`;
      this.animationFrame = requestAnimationFrame(animate);
    });
  }

  /**
   * Show check indication
   */
  showCheck(kingSquare: string): void {
    const kingElement = document.querySelector(`[data-square="${kingSquare}"]`);
    if (!kingElement) return;

    // Add check glow
    kingElement.classList.add('check-glow');

    // Remove after highlight duration
    setTimeout(() => {
      kingElement.classList.remove('check-glow');
    }, this.config.highlightDuration);
  }

  /**
   * Show checkmate indication
   */
  showCheckmate(kingSquare: string): void {
    const kingElement = document.querySelector(`[data-square="${kingSquare}"]`);
    if (!kingElement) return;

    // Add checkmate effect
    kingElement.classList.add('checkmate-glow');

    // Keep the effect (don't auto-remove for checkmate)
  }

  /**
   * Clean up all animations and visualizations
   */
  cleanup(): void {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }

    if (this.shakeTimeout) {
      clearTimeout(this.shakeTimeout);
      this.shakeTimeout = null;
    }

    this.clearHighlights();

    // Remove all animation classes
    const elements = document.querySelectorAll(
      '.invalid-move-shake, .check-glow, .checkmate-glow'
    );
    elements.forEach(element => {
      element.classList.remove(
        'invalid-move-shake',
        'check-glow',
        'checkmate-glow'
      );
    });

    // Remove animated pieces
    const animatedPieces = document.querySelectorAll('.animated-piece');
    animatedPieces.forEach(piece => piece.remove());
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<MoveVisualizationConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get current state
   */
  getState(): MoveVisualizationState {
    return { ...this.state };
  }
}
