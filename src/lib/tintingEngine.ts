/**
 * Tinting Engine: Provides runtime tinting capabilities for pieces and assets
 *
 * Features:
 * - Color tinting with CSS filters and SVG filters
 * - Multiple tinting modes (overlay, multiply, screen, etc.)
 * - Performance-optimized tinting for real-time rendering
 * - Support for both SVG and raster images
 * - Color space transformations
 */

export interface TintingOptions {
  mode?:
    | 'overlay'
    | 'multiply'
    | 'screen'
    | 'soft-light'
    | 'hard-light'
    | 'color-dodge'
    | 'color-burn'
    | 'darken'
    | 'lighten';
  intensity?: number; // 0-1, where 1 is full tint
  preserveAlpha?: boolean;
  preserveSaturation?: boolean;
  colorSpace?: 'srgb' | 'display-p3' | 'rec2020';
}

export interface TintingResult {
  cssFilter?: string;
  svgFilter?: string;
  inlineStyle?: string;
  dataUrl?: string;
}

export class TintingEngine {
  private static instance: TintingEngine;
  private filterCache = new Map<string, string>();
  private svgFilters = new Map<string, string>();

  static getInstance(): TintingEngine {
    if (!TintingEngine.instance) {
      TintingEngine.instance = new TintingEngine();
    }
    return TintingEngine.instance;
  }

  /**
   * Generate CSS filter for tinting
   */
  generateCSSFilter(color: string, options: TintingOptions = {}): string {
    const {
      mode = 'overlay',
      intensity = 1,
      preserveAlpha = true,
      preserveSaturation = false,
    } = options;

    const cacheKey = `${color}-${mode}-${intensity}-${preserveAlpha}-${preserveSaturation}`;

    if (this.filterCache.has(cacheKey)) {
      return this.filterCache.get(cacheKey)!;
    }

    const rgb = this.parseColor(color);
    if (!rgb) return '';

    let filter = '';

    // Base saturation adjustment
    if (!preserveSaturation) {
      filter += `saturate(${1 + intensity * 0.5}) `;
    }

    // Color tinting based on mode
    switch (mode) {
      case 'overlay':
        filter += `brightness(${1 + intensity * 0.2}) contrast(${1 + intensity * 0.3}) `;
        filter += `sepia(${intensity}) hue-rotate(${this.rgbToHue(rgb)}deg) `;
        break;

      case 'multiply':
        filter += `brightness(${1 - intensity * 0.3}) contrast(${1 + intensity * 0.2}) `;
        filter += `sepia(${intensity}) hue-rotate(${this.rgbToHue(rgb)}deg) `;
        break;

      case 'screen':
        filter += `brightness(${1 + intensity * 0.4}) contrast(${1 - intensity * 0.1}) `;
        filter += `sepia(${intensity * 0.7}) hue-rotate(${this.rgbToHue(rgb)}deg) `;
        break;

      case 'soft-light':
        filter += `brightness(${1 + intensity * 0.1}) contrast(${1 + intensity * 0.2}) `;
        filter += `sepia(${intensity * 0.8}) hue-rotate(${this.rgbToHue(rgb)}deg) `;
        break;

      default:
        filter += `sepia(${intensity}) hue-rotate(${this.rgbToHue(rgb)}deg) `;
        break;
    }

    // Alpha preservation
    if (preserveAlpha) {
      filter += 'opacity(1) ';
    }

    filter = filter.trim();
    this.filterCache.set(cacheKey, filter);

    return filter;
  }

  /**
   * Generate SVG filter for more advanced tinting
   */
  generateSVGFilter(color: string, options: TintingOptions = {}): string {
    const { mode = 'overlay', intensity = 1, colorSpace = 'srgb' } = options;

    const cacheKey = `svg-${color}-${mode}-${intensity}-${colorSpace}`;

    if (this.svgFilters.has(cacheKey)) {
      return this.svgFilters.get(cacheKey)!;
    }

    const rgb = this.parseColor(color);
    if (!rgb) return '';

    const filterId = `tint-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const svgFilter = `
      <defs>
        <filter id="${filterId}" color-interpolation-filters="${colorSpace}">
          ${this.generateSVGFilterPrimitives(rgb, mode, intensity)}
        </filter>
      </defs>
    `;

    this.svgFilters.set(cacheKey, svgFilter);

    return svgFilter;
  }

  /**
   * Apply tinting to an image element
   */
  applyTintingToElement(
    element: HTMLElement,
    color: string,
    options: TintingOptions = {}
  ): void {
    const cssFilter = this.generateCSSFilter(color, options);

    if (cssFilter) {
      element.style.filter = cssFilter;
    }
  }

  /**
   * Apply tinting to SVG element
   */
  applySVGTinting(
    svgElement: SVGElement,
    color: string,
    options: TintingOptions = {}
  ): string {
    const svgFilter = this.generateSVGFilter(color, options);

    if (svgFilter) {
      // Insert filter definition into SVG
      const defs =
        svgElement.querySelector('defs') ||
        svgElement.insertBefore(
          document.createElementNS('http://www.w3.org/2000/svg', 'defs'),
          svgElement.firstChild
        );

      defs.insertAdjacentHTML('beforeend', svgFilter);

      // Return filter ID for use
      const filterId = svgFilter.match(/id="([^"]+)"/)?.[1];
      return filterId || '';
    }

    return '';
  }

  /**
   * Create tinted version of an image
   */
  async createTintedImage(
    imageUrl: string,
    color: string,
    options: TintingOptions = {}
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;

        // Draw original image
        ctx.drawImage(img, 0, 0);

        // Apply tinting
        const cssFilter = this.generateCSSFilter(color, options);
        if (cssFilter) {
          ctx.filter = cssFilter;
          ctx.drawImage(img, 0, 0);
        }

        try {
          const dataUrl = canvas.toDataURL('image/png');
          resolve(dataUrl);
        } catch (error) {
          reject(error);
        }
      };

      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = imageUrl;
    });
  }

  /**
   * Parse color string to RGB values
   */
  private parseColor(
    color: string
  ): { r: number; g: number; b: number } | null {
    // Handle hex colors
    if (color.startsWith('#')) {
      const hex = color.slice(1);
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);

      if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
        return { r, g, b };
      }
    }

    // Handle rgb() colors
    const rgbMatch = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (rgbMatch) {
      return {
        r: parseInt(rgbMatch[1]),
        g: parseInt(rgbMatch[2]),
        b: parseInt(rgbMatch[3]),
      };
    }

    // Handle named colors (basic set)
    const namedColors: Record<string, { r: number; g: number; b: number }> = {
      white: { r: 255, g: 255, b: 255 },
      black: { r: 0, g: 0, b: 0 },
      red: { r: 255, g: 0, b: 0 },
      green: { r: 0, g: 128, b: 0 },
      blue: { r: 0, g: 0, b: 255 },
      yellow: { r: 255, g: 255, b: 0 },
      orange: { r: 255, g: 165, b: 0 },
      purple: { r: 128, g: 0, b: 128 },
      pink: { r: 255, g: 192, b: 203 },
      cyan: { r: 0, g: 255, b: 255 },
      magenta: { r: 255, g: 0, b: 255 },
      lime: { r: 0, g: 255, b: 0 },
      gray: { r: 128, g: 128, b: 128 },
      grey: { r: 128, g: 128, b: 128 },
    };

    return namedColors[color.toLowerCase()] || null;
  }

  /**
   * Convert RGB to hue value for CSS hue-rotate
   */
  private rgbToHue(rgb: { r: number; g: number; b: number }): number {
    const { r, g, b } = rgb;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    let hue = 0;

    if (delta !== 0) {
      if (max === r) {
        hue = ((g - b) / delta) % 6;
      } else if (max === g) {
        hue = (b - r) / delta + 2;
      } else {
        hue = (r - g) / delta + 4;
      }
    }

    return Math.round(hue * 60);
  }

  /**
   * Generate SVG filter primitives
   */
  private generateSVGFilterPrimitives(
    rgb: { r: number; g: number; b: number },
    mode: string,
    intensity: number
  ): string {
    const { r, g, b } = rgb;
    const rNorm = r / 255;
    const gNorm = g / 255;
    const bNorm = b / 255;

    switch (mode) {
      case 'multiply':
        return `
          <feColorMatrix type="matrix" values="
            ${rNorm * intensity} 0 0 0 0
            0 ${gNorm * intensity} 0 0 0
            0 0 ${bNorm * intensity} 0 0
            0 0 0 1 0
          "/>
        `;

      case 'screen':
        return `
          <feColorMatrix type="matrix" values="
            ${1 + (rNorm - 1) * intensity} 0 0 0 0
            0 ${1 + (gNorm - 1) * intensity} 0 0 0
            0 0 ${1 + (bNorm - 1) * intensity} 0 0
            0 0 0 1 0
          "/>
        `;

      default:
        return `
          <feColorMatrix type="hueRotate" values="${this.rgbToHue(rgb)}"/>
          <feComponentTransfer>
            <feFuncR type="discrete" tableValues="${rNorm * intensity}"/>
            <feFuncG type="discrete" tableValues="${gNorm * intensity}"/>
            <feFuncB type="discrete" tableValues="${bNorm * intensity}"/>
          </feComponentTransfer>
        `;
    }
  }

  /**
   * Clear caches
   */
  clearCache(): void {
    this.filterCache.clear();
    this.svgFilters.clear();
  }
}

// Default tinting engine instance
export const tintingEngine = TintingEngine.getInstance();

// Utility functions for common tinting operations
export const TintingUtils = {
  /**
   * Create a tinted piece element
   */
  createTintedPiece(
    pieceSymbol: string,
    color: string,
    options: TintingOptions = {}
  ): HTMLElement {
    const element = document.createElement('div');
    element.textContent = pieceSymbol;
    element.style.fontSize = '2em';
    element.style.textAlign = 'center';
    element.style.lineHeight = '1';

    tintingEngine.applyTintingToElement(element, color, options);

    return element;
  },

  /**
   * Apply team colors to pieces
   */
  applyTeamColors(
    pieces: HTMLElement[],
    whiteColor: string,
    blackColor: string,
    options: TintingOptions = {}
  ): void {
    pieces.forEach(piece => {
      const isWhite =
        piece.classList.contains('white') ||
        piece.textContent === piece.textContent?.toUpperCase();

      const color = isWhite ? whiteColor : blackColor;
      tintingEngine.applyTintingToElement(piece, color, options);
    });
  },

  /**
   * Create color palette for piece tinting
   */
  createColorPalette(baseColor: string, count: number = 8): string[] {
    const rgb = tintingEngine['parseColor'](baseColor);
    if (!rgb) return [];

    const palette: string[] = [];
    const step = 360 / count;

    for (let i = 0; i < count; i++) {
      const hue = (tintingEngine['rgbToHue'](rgb) + step * i) % 360;
      palette.push(`hsl(${hue}, 70%, 50%)`);
    }

    return palette;
  },
};
