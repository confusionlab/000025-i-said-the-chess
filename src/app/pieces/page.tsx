import PiecesLibrary from '@/components/PiecesLibrary';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function PiecesPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-amber-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-amber-800 dark:text-amber-200 mb-4">
            Pieces Library
          </h1>
          <p className="text-lg text-amber-700 dark:text-amber-300">
            Create and manage custom chess pieces
          </p>
        </header>

        <main className="max-w-6xl mx-auto">
          <Card className="mb-8">
            <CardContent className="p-8">
              <PiecesLibrary />
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
