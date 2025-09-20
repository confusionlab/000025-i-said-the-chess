import Link from 'next/link';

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
            <Link
              href="/play"
              className="group bg-white dark:bg-gray-800 rounded-xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
            >
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center">
                  <span className="text-2xl">♔</span>
                </div>
                <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
                  Play
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Start a new game with your custom boards and pieces
                </p>
              </div>
            </Link>

            <Link
              href="/pieces"
              className="group bg-white dark:bg-gray-800 rounded-xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
            >
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center">
                  <span className="text-2xl">♟️</span>
                </div>
                <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
                  Pieces Library
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Create and manage custom chess pieces with unique movements
                </p>
              </div>
            </Link>

            <Link
              href="/boards"
              className="group bg-white dark:bg-gray-800 rounded-xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
            >
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center">
                  <span className="text-2xl">🏁</span>
                </div>
                <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
                  Boards Library
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Design custom boards with different sizes and piece
                  arrangements
                </p>
              </div>
            </Link>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl p-8 shadow-lg">
            <h2 className="text-3xl font-semibold text-gray-800 dark:text-gray-200 mb-6 text-center">
              Features
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-xl font-semibold text-amber-700 dark:text-amber-300">
                  Custom Pieces
                </h3>
                <ul className="space-y-2 text-gray-600 dark:text-gray-400">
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
                <ul className="space-y-2 text-gray-600 dark:text-gray-400">
                  <li>• Choose any board size</li>
                  <li>• Drag and drop piece placement</li>
                  <li>• Set promotion rules</li>
                  <li>• Validate board configurations</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Admin Link */}
          <div className="text-center mt-8">
            <Link
              href="/admin"
              className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            >
              Admin Panel
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
