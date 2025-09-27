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
        className="w-content h-content flex flex-col items-center justify-center gap-8"
      >
        <h1 id="home-title" className="mb-4 text-6xl font-bold text-stone-800">
          I Said The Chess
        </h1>
        <div className="mb-12 flex flex-row">
          <Card className="group h-content w-content cursor-pointer">
            <Link href="/pieces" className="block">
              <CardHeader className="text-center">
                <div className="h-content mx-auto mb-4 flex w-[350px] items-center justify-center">
                  <img
                    src="/assets/home-pieces.jpg"
                    alt="Pieces"
                    className="multiple-images h-full w-full mix-blend-multiply"
                  />
                </div>
                <CardTitle className="text-5xl">Pieces</CardTitle>
              </CardHeader>
            </Link>
          </Card>

          <Card className="group h-content w-content cursor-pointer">
            <Link href="/boards" className="block">
              <CardHeader className="text-center">
                <div className="h-content mx-auto mb-4 flex w-[350px] items-center justify-center">
                  <img
                    src="/assets/home-boards.jpg"
                    alt="Boards"
                    className="multiple-images h-full w-full mix-blend-multiply"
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
