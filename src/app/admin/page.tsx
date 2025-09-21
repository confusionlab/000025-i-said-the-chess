'use client';

import { useMutation } from 'convex/react';
import React, { useState } from 'react';

import { api } from '@/convex/_generated/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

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
          <Card>
            <CardHeader>
              <CardTitle>Data Management</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-medium mb-3">
                  Seed Sample Data
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Populate the database with sample pieces and effects for
                  testing.
                </p>

                <Button
                  onClick={handleSeedData}
                  disabled={isSeeding}
                >
                  {isSeeding ? 'Seeding...' : 'Seed Sample Data'}
                </Button>
              </div>

              {seedResult && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Seed Result:</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {seedResult}
                    </pre>
                  </CardContent>
                </Card>
              )}

              <Separator />

              <div>
                <h3 className="text-lg font-medium mb-3">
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
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
