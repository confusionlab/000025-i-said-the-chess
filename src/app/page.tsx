import Link from 'next/link';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <h1 className="text-6xl font-bold text-stone-800 dark:text-stone-200 mb-4">
            I Said The Chess
          </h1>
          <p className="text-xl text-stone-700 dark:text-stone-300 max-w-2xl mx-auto">
            A customizable chess app where you can create custom pieces, design
            unique boards, and play with your own rules.
          </p>
        </header>

        <main className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <Card className="group hover:shadow-xl transition-all duration-300 hover:scale-105 cursor-pointer">
              <Link href="/play" className="block">
                <CardHeader className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-stone-100 dark:bg-stone-900 rounded-full flex items-center justify-center">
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
                  <div className="w-16 h-16 mx-auto mb-4 bg-stone-100 dark:bg-stone-900 rounded-full flex items-center justify-center">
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
                  <div className="w-16 h-16 mx-auto mb-4 bg-stone-100 dark:bg-stone-900 rounded-full flex items-center justify-center">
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
        </main>
      </div>
    </div>
  );
}
