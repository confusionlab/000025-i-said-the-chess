export default function PlayPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-amber-50 to-amber-100 dark:from-gray-900 dark:to-gray-800">
            <div className="container mx-auto px-4 py-8">
                <header className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-amber-800 dark:text-amber-200 mb-4">
                        Play Chess
                    </h1>
                    <p className="text-lg text-amber-700 dark:text-amber-300">
                        Choose a board and start playing
                    </p>
                </header>

                <main className="max-w-4xl mx-auto">
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-8 shadow-lg">
                        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-6">
                            Select Board
                        </h2>
                        <div className="text-center py-12">
                            <p className="text-gray-600 dark:text-gray-400 mb-4">
                                Board selection will be implemented here
                            </p>
                            <div className="w-64 h-64 mx-auto bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                                <span className="text-gray-400">Chess Board Preview</span>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
