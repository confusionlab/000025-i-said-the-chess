'use client';

import { useMutation } from 'convex/react';
import React, { useState } from 'react';

import { api } from '@/convex/_generated/api';

export default function AdminPage() {
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState<string | null>(null);

  const seedPieces = useMutation(api.seedPieces.seedPieces);
  const seedEffects = useMutation(api.seedEffects.seedEffects);

  const handleSeedData = async () => {
    setIsSeeding(true);
    setSeedResult(null);

    try {
      const piecesResult = await seedPieces({});
      const effectsResult = await seedEffects({});

      setSeedResult(
        `Pieces: ${piecesResult.message}\nEffects: ${effectsResult.message}`
      );
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Failed to seed data:', error);
      setSeedResult('Failed to seed data. Check console for details.');
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-amber-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-amber-800 dark:text-amber-200 mb-4">
            Admin Panel
          </h1>
          <p className="text-lg text-amber-700 dark:text-amber-300">
            Manage application data
          </p>
        </header>

        <main className="max-w-2xl mx-auto">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-8 shadow-lg">
            <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-6">
              Data Management
            </h2>

            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
                  Seed Sample Data
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Populate the database with sample pieces and effects for
                  testing.
                </p>

                <button
                  onClick={handleSeedData}
                  disabled={isSeeding}
                  className="bg-amber-600 hover:bg-amber-700 disabled:bg-gray-400 text-white px-6 py-2 rounded-lg transition-colors font-medium"
                >
                  {isSeeding ? 'Seeding...' : 'Seed Sample Data'}
                </button>
              </div>

              {seedResult && (
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                    Seed Result:
                  </h4>
                  <pre className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                    {seedResult}
                  </pre>
                </div>
              )}

              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-3">
                  Quick Links
                </h3>
                <div className="space-y-2">
                  <a
                    href="/pieces"
                    className="block text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 transition-colors"
                  >
                    → Pieces Library
                  </a>
                  <a
                    href="/boards"
                    className="block text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 transition-colors"
                  >
                    → Boards Library
                  </a>
                  <a
                    href="/play"
                    className="block text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 transition-colors"
                  >
                    → Play Chess
                  </a>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
