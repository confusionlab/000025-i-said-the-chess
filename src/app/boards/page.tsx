export default function BoardsPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-amber-50 to-amber-100 dark:from-gray-900 dark:to-gray-800">
            <div className="container mx-auto px-4 py-8">
                <header className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-amber-800 dark:text-amber-200 mb-4">
                        Boards Library
                    </h1>
                    <p className="text-lg text-amber-700 dark:text-amber-300">
                        Create and manage custom chess boards
                    </p>
                </header>

                <main className="max-w-6xl mx-auto">
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-8 shadow-lg mb-8">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200">
                                Your Boards
                            </h2>
                            <button className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2 rounded-lg transition-colors">
                                Create New Board
                            </button>
                        </div>

                        <div className="text-center py-12">
                            <p className="text-gray-600 dark:text-gray-400 mb-4">
                                Board management will be implemented here
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {[1, 2].map((i) => (
                                    <div key={i} className="w-48 h-48 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                                        <span className="text-gray-400">8x8 Board Preview</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
