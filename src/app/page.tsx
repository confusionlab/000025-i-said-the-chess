import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-amber-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <h1 className="text-6xl font-bold text-amber-800 dark:text-amber-200 mb-4">
            I Said The Chess
          </h1>
          <p className="text-xl text-amber-700 dark:text-amber-300 max-w-2xl mx-auto">
            A customizable chess app where you can create custom pieces, design
            unique boards, and play with your own rules.
          </p>
        </header>

        <main className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <Card className="group hover:shadow-xl transition-all duration-300 hover:scale-105 cursor-pointer">
              <Link href="/play" className="block">
                <CardHeader className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center">
                    <span className="text-2xl">♔</span>
                  </div>
                  <CardTitle className="text-2xl">Play</CardTitle>
                  <CardDescription>
                    Start a new game with your custom boards and pieces
                  </CardDescription>
                </CardHeader>
              </Link>
            </Card>

            <Card className="group hover:shadow-xl transition-all duration-300 hover:scale-105 cursor-pointer">
              <Link href="/pieces" className="block">
                <CardHeader className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center">
                    <span className="text-2xl">♟️</span>
                  </div>
                  <CardTitle className="text-2xl">Pieces Library</CardTitle>
                  <CardDescription>
                    Create and manage custom chess pieces with unique movements
                  </CardDescription>
                </CardHeader>
              </Link>
            </Card>

            <Card className="group hover:shadow-xl transition-all duration-300 hover:scale-105 cursor-pointer">
              <Link href="/boards" className="block">
                <CardHeader className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center">
                    <span className="text-2xl">🏁</span>
                  </div>
                  <CardTitle className="text-2xl">Boards Library</CardTitle>
                  <CardDescription>
                    Design custom boards with different sizes and piece
                    arrangements
                  </CardDescription>
                </CardHeader>
              </Link>
            </Card>
          </div>

          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="text-3xl text-center">Features</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-amber-700 dark:text-amber-300">
                    Custom Pieces
                  </h3>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• Design unique movement patterns</li>
                    <li>• Upload custom artwork</li>
                    <li>• Add special effects and abilities</li>
                    <li>• Configure first-move variations</li>
                  </ul>
                </div>
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-amber-700 dark:text-amber-300">
                    Custom Boards
                  </h3>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• Choose any board size</li>
                    <li>• Drag and drop piece placement</li>
                    <li>• Set promotion rules</li>
                    <li>• Validate board configurations</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Admin Link */}
          <div className="text-center mt-8">
            <Button variant="ghost" asChild>
              <Link href="/admin">
                Admin Panel
              </Link>
            </Button>
          </div>
        </main>
      </div>
    </div>
  );
}
