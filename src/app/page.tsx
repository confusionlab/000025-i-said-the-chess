import Link from 'next/link';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  return (
    <div
      id="home"
      className="h-screen w-screen flex flex-col items-center justify-center bg-background"
    >
      <div
        id="home-content"
        className="w-content h-content flex flex-col items-center justify-center"
      >
        <h1 id="home-title" className="text-6xl font-bold text-stone-800 mb-4">
          I Said The Chess
        </h1>
        <div className="flex flex-row gap-8 mb-12">
          <Card className="group w-60 h-content cursor-pointer">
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

          <Card className="group w-60 h-content cursor-pointer">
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
      </div>
    </div>
  );
}
