/**
 * Tinting Demo Component: Demonstrates the tinting capabilities
 *
 * Features:
 * - Color picker for piece tinting
 * - Tinting mode selection
 * - Real-time preview
 * - MIME validation demo
 */

'use client';

import React, { useState, useCallback } from 'react';

import { TintingOptions } from '@/lib/tintingEngine';

import AssetUploader from './AssetUploader';
import BoardRenderer from './BoardRenderer';

const TintingDemo: React.FC = () => {
  const [whiteTint, setWhiteTint] = useState('#ff6b6b');
  const [blackTint, setBlackTint] = useState('#4ecdc4');
  const [tintingMode, setTintingMode] =
    useState<TintingOptions['mode']>('overlay');
  const [tintingIntensity, setTintingIntensity] = useState(0.7);
  const [showMimeValidation, setShowMimeValidation] = useState(false);

  // Sample position for tinting demo (using generic piece symbols)
  const samplePosition = {
    a1: 'A', // Generic piece A
    b1: 'B', // Generic piece B
    c1: 'C', // Generic piece C
    d1: 'D', // Generic piece D
    e1: 'E', // Generic piece E
    f1: 'F', // Generic piece F
    g1: 'G', // Generic piece G
    h1: 'H', // Generic piece H
    a2: 'a', // Generic piece a (lowercase)
    b2: 'b', // Generic piece b (lowercase)
    c2: 'c', // Generic piece c (lowercase)
    d2: 'd', // Generic piece d (lowercase)
    e2: 'e', // Generic piece e (lowercase)
    f2: 'f', // Generic piece f (lowercase)
    g2: 'g', // Generic piece g (lowercase)
    h2: 'h', // Generic piece h (lowercase)
    a7: 'a', // Generic piece a (lowercase)
    b7: 'b', // Generic piece b (lowercase)
    c7: 'c', // Generic piece c (lowercase)
    d7: 'd', // Generic piece d (lowercase)
    e7: 'e', // Generic piece e (lowercase)
    f7: 'f', // Generic piece f (lowercase)
    g7: 'g', // Generic piece g (lowercase)
    h7: 'h', // Generic piece h (lowercase)
    a8: 'A', // Generic piece A
    b8: 'B', // Generic piece B
    c8: 'C', // Generic piece C
    d8: 'D', // Generic piece D
    e8: 'E', // Generic piece E
    f8: 'F', // Generic piece F
    g8: 'G', // Generic piece G
    h8: 'H', // Generic piece H
  };

  const tintingOptions: TintingOptions = {
    mode: tintingMode,
    intensity: tintingIntensity,
    preserveAlpha: true,
    preserveSaturation: false,
  };

  const handleAssetUpload = useCallback((asset: any) => {
    console.log('Asset uploaded:', asset);
  }, []);

  const handleAssetError = useCallback((error: string) => {
    console.error('Asset upload error:', error);
  }, []);

  return (
    <div className="space-y-6 p-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Tinting & Asset Management Demo
        </h1>
        <p className="text-gray-600">
          Task 6.1: Art/Assets pipeline with PNG/SVG upload constraints,
          thumbnails, and content hash deduplication
          <br />
          Task 6.2: Tinting option at render time with MIME sniffing and
          client-side validation
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tinting Controls */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">
            Piece Tinting Controls
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                White Pieces Color
              </label>
              <input
                type="color"
                value={whiteTint}
                onChange={e => setWhiteTint(e.target.value)}
                className="w-full h-10 border border-gray-300 rounded-md cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Black Pieces Color
              </label>
              <input
                type="color"
                value={blackTint}
                onChange={e => setBlackTint(e.target.value)}
                className="w-full h-10 border border-gray-300 rounded-md cursor-pointer"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tinting Mode
            </label>
            <select
              value={tintingMode}
              onChange={e =>
                setTintingMode(e.target.value as TintingOptions['mode'])
              }
              className="w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="overlay">Overlay</option>
              <option value="multiply">Multiply</option>
              <option value="screen">Screen</option>
              <option value="soft-light">Soft Light</option>
              <option value="hard-light">Hard Light</option>
              <option value="color-dodge">Color Dodge</option>
              <option value="color-burn">Color Burn</option>
              <option value="darken">Darken</option>
              <option value="lighten">Lighten</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tinting Intensity: {Math.round(tintingIntensity * 100)}%
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={tintingIntensity}
              onChange={e => setTintingIntensity(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* Asset Upload Demo */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">
            Asset Upload Demo
          </h2>

          <div className="mb-4">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={showMimeValidation}
                onChange={e => setShowMimeValidation(e.target.checked)}
                className="rounded"
              />
              <span className="text-sm text-gray-700">
                Show MIME validation details
              </span>
            </label>
          </div>

          <AssetUploader
            onUpload={handleAssetUpload}
            onError={handleAssetError}
            maxFileSize={2 * 1024 * 1024} // 2MB
            allowedMimeTypes={[
              'image/png',
              'image/svg+xml',
              'image/jpeg',
              'image/webp',
            ]}
            maxWidth={1024}
            maxHeight={1024}
            className="border-2 border-dashed border-gray-300 rounded-lg"
          />

          {showMimeValidation && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-2">
                MIME Validation Features:
              </h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Magic number validation for PNG, JPEG, GIF, WebP, BMP</li>
                <li>• SVG structure validation (XML declaration, svg tags)</li>
                <li>• Content-based type detection</li>
                <li>• Confidence scoring for validation results</li>
                <li>• Automatic thumbnail generation (256px, 128px)</li>
                <li>• Content hash deduplication</li>
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Chess Board with Tinting */}
      <div className="flex justify-center">
        <div className="border border-gray-300 rounded-lg p-4 bg-white shadow-lg">
          <BoardRenderer
            boardSize={{ rows: 8, cols: 8 }}
            position={samplePosition}
            squareSize={50}
            pieceTinting={{
              white: { color: whiteTint, options: tintingOptions },
              black: { color: blackTint, options: tintingOptions },
            }}
            darkSquareColor="#b58863"
            lightSquareColor="#f0d9b5"
            enableAnimations={true}
          />
        </div>
      </div>

      {/* Feature Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        <div className="p-4 bg-blue-50 rounded-lg">
          <h3 className="font-semibold text-blue-900 mb-2">
            Task 6.1: Asset Pipeline
          </h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>✅ PNG/SVG upload constraints</li>
            <li>✅ Automatic thumbnail generation (256px, 128px)</li>
            <li>✅ Content hash deduplication</li>
            <li>✅ Enhanced MIME type validation</li>
            <li>✅ Client-side file validation</li>
            <li>✅ Convex integration with asset management</li>
          </ul>
        </div>

        <div className="p-4 bg-green-50 rounded-lg">
          <h3 className="font-semibold text-green-900 mb-2">
            Task 6.2: Tinting System
          </h3>
          <ul className="text-sm text-green-800 space-y-1">
            <li>✅ Runtime tinting with CSS filters</li>
            <li>✅ Multiple tinting modes (overlay, multiply, etc.)</li>
            <li>✅ Performance-optimized rendering</li>
            <li>✅ SVG and raster image support</li>
            <li>✅ Enhanced MIME sniffing</li>
            <li>✅ Client-side validation improvements</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default TintingDemo;
