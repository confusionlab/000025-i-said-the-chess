import PiecesLibrary from '@/components/PiecesLibrary';
import BackButton from '@/components/BackButton';
import { Card, CardContent } from '@/components/ui/card';

export default function PiecesPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <BackButton />
        </div>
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
