import Link from 'next/link';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  return (
    <div
      id="home"
      className="bg-background flex h-screen w-screen flex-col items-center justify-center"
    >
      <div
        id="home-content"
        className="w-content h-content flex flex-col items-center justify-center"
      >
        <h1 id="home-title" className="mb-4 text-6xl font-bold text-stone-800">
          I Said The Chess
        </h1>
        <div className="mb-12 flex flex-row gap-8">
          <Card className="group h-content w-60 cursor-pointer">
            <Link href="/pieces" className="block">
              <CardHeader className="text-center">
                <div className="w-content h-content mx-auto mb-4 flex items-center justify-center rounded-full bg-stone-100">
                  <img
                    src="/assets/pieces.png"
                    alt="Pieces"
                    className="h-full w-full object-cover"
                  />
                </div>
                <CardTitle className="text-5xl">Pieces</CardTitle>
              </CardHeader>
            </Link>
          </Card>

          <Card className="group h-content w-60 cursor-pointer">
            <Link href="/boards" className="block">
              <CardHeader className="text-center">
                <div className="w-content h-content mx-auto mb-4 flex items-center justify-center rounded-full bg-stone-100">
                  <img
                    src="/assets/boards.png"
                    alt="Boards"
                    className="h-full w-full object-cover"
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
