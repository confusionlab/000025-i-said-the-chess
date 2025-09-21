import Link from 'next/link';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <h1 className="text-6xl font-bold text-stone-800 mb-4">
            I Said The Chess
          </h1>
        </header>

        <main className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            <Card className="group  cursor-pointer">
              <Link href="/pieces" className="block">
                <CardHeader className="text-center">
                  <div className="w-content h-content mx-auto mb-4 bg-stone-100 rounded-full flex items-center justify-center">
                    <img
                      src="/assets/pieces.png"
                      alt="Pieces"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <CardTitle className="text-5xl">Pieces</CardTitle>
                </CardHeader>
              </Link>
            </Card>

            <Card className="group cursor-pointer">
              <Link href="/boards" className="block">
                <CardHeader className="text-center">
                  <div className="w-content h-content mx-auto mb-4 bg-stone-100 rounded-full flex items-center justify-center">
                    <img
                      src="/assets/boards.png"
                      alt="Boards"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <CardTitle className="text-5xl">Boards</CardTitle>
                </CardHeader>
              </Link>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
