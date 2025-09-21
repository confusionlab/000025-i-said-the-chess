import PiecesLibrary from '@/components/library';
import BackButton from '@/components/BackButton';
import { Card, CardContent } from '@/components/ui/card';

export default function PiecesPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <main className="max-w-6xl mx-auto">
          <PiecesLibrary title="Pieces Library" />
        </main>
      </div>
    </div>
  );
}
