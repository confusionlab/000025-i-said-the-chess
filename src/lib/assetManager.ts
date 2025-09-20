/**
 * Asset Manager: Handles file uploads, validation, thumbnails, and content hash deduplication
 *
 * Features:
 * - PNG/SVG upload constraints and validation
 * - Automatic thumbnail generation (256px, 128px)
 * - Content hash deduplication
 * - MIME type detection and validation
 * - Client-side file validation
 */

import crypto from 'crypto';

export interface AssetUploadOptions {
  maxFileSize?: number; // in bytes
  allowedMimeTypes?: string[];
  maxWidth?: number;
  maxHeight?: number;
  generateThumbnails?: boolean;
  thumbnailSizes?: { width: number; height: number }[];
}

export interface AssetMetadata {
  width?: number;
  height?: number;
  fileSize: number;
  mimeType: string;
  contentHash: string;
  originalName: string;
  uploadedAt: Date;
}

export interface ThumbnailInfo {
  size: { width: number; height: number };
  url: string;
  dataUrl?: string;
}

export interface ProcessedAsset {
  url: string;
  thumbnails: ThumbnailInfo[];
  metadata: AssetMetadata;
}

// Default constraints
const DEFAULT_CONSTRAINTS: Required<AssetUploadOptions> = {
  maxFileSize: 5 * 1024 * 1024, // 5MB
  allowedMimeTypes: ['image/png', 'image/svg+xml'],
  maxWidth: 2048,
  maxHeight: 2048,
  generateThumbnails: true,
  thumbnailSizes: [
    { width: 256, height: 256 },
    { width: 128, height: 128 },
  ],
};

export class AssetManager {
  private constraints: Required<AssetUploadOptions>;

  constructor(options: AssetUploadOptions = {}) {
    this.constraints = { ...DEFAULT_CONSTRAINTS, ...options };
  }

  /**
   * Validate file before upload
   */
  validateFile(file: File): { valid: boolean; error?: string } {
    // Check file size
    if (file.size > this.constraints.maxFileSize) {
      return {
        valid: false,
        error: `File size exceeds ${this.constraints.maxFileSize / 1024 / 1024}MB limit`,
      };
    }

    // Check MIME type
    if (!this.constraints.allowedMimeTypes.includes(file.type)) {
      return {
        valid: false,
        error: `File type ${file.type} not allowed. Allowed types: ${this.constraints.allowedMimeTypes.join(', ')}`,
      };
    }

    return { valid: true };
  }

  /**
   * Generate content hash for deduplication
   */
  async generateContentHash(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const hash = crypto.createHash('sha256');
    hash.update(new Uint8Array(arrayBuffer));
    return hash.digest('hex');
  }

  /**
   * Get image dimensions from file
   */
  async getImageDimensions(
    file: File
  ): Promise<{ width: number; height: number } | null> {
    if (!file.type.startsWith('image/')) {
      return null;
    }

    return new Promise(resolve => {
      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };

      img.src = url;
    });
  }

  /**
   * Generate thumbnail from image file
   */
  async generateThumbnail(
    file: File,
    targetSize: { width: number; height: number }
  ): Promise<string | null> {
    if (!file.type.startsWith('image/')) {
      return null;
    }

    return new Promise(resolve => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(url);

        if (!ctx) {
          resolve(null);
          return;
        }

        // Calculate scaling to fit within target size while maintaining aspect ratio
        const scale = Math.min(
          targetSize.width / img.naturalWidth,
          targetSize.height / img.naturalHeight
        );

        const scaledWidth = img.naturalWidth * scale;
        const scaledHeight = img.naturalHeight * scale;

        canvas.width = targetSize.width;
        canvas.height = targetSize.height;

        // Center the scaled image
        const offsetX = (targetSize.width - scaledWidth) / 2;
        const offsetY = (targetSize.height - scaledHeight) / 2;

        ctx.drawImage(img, offsetX, offsetY, scaledWidth, scaledHeight);

        try {
          const dataUrl = canvas.toDataURL('image/png', 0.9);
          resolve(dataUrl);
        } catch (error) {
          console.error('Failed to generate thumbnail:', error);
          resolve(null);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };

      img.src = url;
    });
  }

  /**
   * Process file for upload
   */
  async processFile(file: File): Promise<ProcessedAsset> {
    const validation = this.validateFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Get image dimensions
    const dimensions = await this.getImageDimensions(file);
    if (dimensions) {
      if (
        dimensions.width > this.constraints.maxWidth ||
        dimensions.height > this.constraints.maxHeight
      ) {
        throw new Error(
          `Image dimensions ${dimensions.width}x${dimensions.height} exceed maximum ${this.constraints.maxWidth}x${this.constraints.maxHeight}`
        );
      }
    }

    // Generate content hash
    const contentHash = await this.generateContentHash(file);

    // Generate thumbnails if enabled
    const thumbnails: ThumbnailInfo[] = [];
    if (this.constraints.generateThumbnails && file.type.startsWith('image/')) {
      for (const size of this.constraints.thumbnailSizes) {
        const thumbnailDataUrl = await this.generateThumbnail(file, size);
        if (thumbnailDataUrl) {
          thumbnails.push({
            size,
            url: '', // Will be set when uploaded to server
            dataUrl: thumbnailDataUrl,
          });
        }
      }
    }

    // Create file URL for preview
    const url = URL.createObjectURL(file);

    const metadata: AssetMetadata = {
      width: dimensions?.width,
      height: dimensions?.height,
      fileSize: file.size,
      mimeType: file.type,
      contentHash,
      originalName: file.name,
      uploadedAt: new Date(),
    };

    return {
      url,
      thumbnails,
      metadata,
    };
  }

  /**
   * MIME type detection and validation
   */
  static detectMimeType(file: File): string {
    // First check the file's MIME type
    if (file.type) {
      return file.type;
    }

    // Fallback to extension-based detection
    const extension = file.name.split('.').pop()?.toLowerCase();
    const mimeMap: Record<string, string> = {
      png: 'image/png',
      svg: 'image/svg+xml',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      webp: 'image/webp',
    };

    return mimeMap[extension || ''] || 'application/octet-stream';
  }

  /**
   * Validate MIME type by reading file header with enhanced sniffing
   */
  static async validateMimeType(
    file: File
  ): Promise<{ valid: boolean; detectedType?: string; confidence: number }> {
    const expectedMime = file.type;
    const result = { valid: false, detectedType: '', confidence: 0 };

    // Read first 32 bytes for more comprehensive detection
    const arrayBuffer = await file.slice(0, 32).arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    // PNG signature: 89 50 4E 47 0D 0A 1A 0A
    if (expectedMime === 'image/png') {
      const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
      const isValid = pngSignature.every(
        (byte, index) => bytes[index] === byte
      );
      result.valid = isValid;
      result.detectedType = 'image/png';
      result.confidence = isValid ? 100 : 0;
      return result;
    }

    // SVG files - read more bytes for better detection
    if (expectedMime === 'image/svg+xml') {
      const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      const hasXmlDeclaration = text.includes('<?xml');
      const hasSvgTag = text.includes('<svg');
      const hasValidSvgStructure =
        text.includes('xmlns') || text.includes('version');

      if (hasXmlDeclaration && hasSvgTag) {
        result.valid = true;
        result.detectedType = 'image/svg+xml';
        result.confidence = 95;
      } else if (hasSvgTag) {
        result.valid = true;
        result.detectedType = 'image/svg+xml';
        result.confidence = 80;
      } else {
        result.valid = false;
        result.detectedType = 'image/svg+xml';
        result.confidence = 20;
      }
      return result;
    }

    // JPEG signature: FF D8 FF
    if (expectedMime === 'image/jpeg') {
      const isValidJpeg =
        bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      result.valid = isValidJpeg;
      result.detectedType = 'image/jpeg';
      result.confidence = isValidJpeg ? 100 : 0;
      return result;
    }

    // WebP signature: 52 49 46 46 ... 57 45 42 50
    if (expectedMime === 'image/webp') {
      const isValidWebP =
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50;
      result.valid = isValidWebP;
      result.detectedType = 'image/webp';
      result.confidence = isValidWebP ? 100 : 0;
      return result;
    }

    // GIF signature: 47 49 46 38 (GIF8)
    if (expectedMime === 'image/gif') {
      const isValidGif =
        bytes[0] === 0x47 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x38;
      result.valid = isValidGif;
      result.detectedType = 'image/gif';
      result.confidence = isValidGif ? 100 : 0;
      return result;
    }

    // BMP signature: 42 4D
    if (expectedMime === 'image/bmp') {
      const isValidBmp = bytes[0] === 0x42 && bytes[1] === 0x4d;
      result.valid = isValidBmp;
      result.detectedType = 'image/bmp';
      result.confidence = isValidBmp ? 100 : 0;
      return result;
    }

    // Generic image validation - check for common image magic numbers
    const detectedType = AssetManager.detectImageTypeFromBytes(bytes);
    if (detectedType) {
      result.valid = expectedMime === detectedType;
      result.detectedType = detectedType;
      result.confidence = result.valid ? 90 : 70;
    } else {
      result.valid = false;
      result.detectedType = expectedMime;
      result.confidence = 10;
    }

    return result;
  }

  /**
   * Detect image type from byte signature
   */
  static detectImageTypeFromBytes(bytes: Uint8Array): string | null {
    // PNG
    if (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    ) {
      return 'image/png';
    }

    // JPEG
    if (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    ) {
      return 'image/jpeg';
    }

    // GIF
    if (
      bytes.length >= 6 &&
      bytes[0] === 0x47 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x38
    ) {
      return 'image/gif';
    }

    // WebP
    if (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    ) {
      return 'image/webp';
    }

    // BMP
    if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4d) {
      return 'image/bmp';
    }

    // SVG (text-based)
    const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    if (text.includes('<svg') || text.includes('<?xml')) {
      return 'image/svg+xml';
    }

    return null;
  }

  /**
   * Clean up object URLs
   */
  static cleanupUrls(urls: string[]): void {
    urls.forEach(url => {
      if (url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
      }
    });
  }
}

// Utility functions for content hash deduplication
export const ContentHashUtils = {
  /**
   * Generate SHA-256 hash of file content
   */
  async hashFile(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  },

  /**
   * Generate hash from URL (for server-side deduplication)
   */
  async hashFromUrl(url: string): Promise<string> {
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  },
};

// Default asset manager instance
export const defaultAssetManager = new AssetManager();
