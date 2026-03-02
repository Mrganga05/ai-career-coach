"use client";

import { useEffect } from "react";

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("Global Error Caught:", error);
    }, [error]);

    return (
        <html>
            <body>
                <div className="flex min-h-screen flex-col items-center justify-center bg-black text-white p-4">
                    <h2 className="text-2xl font-bold text-red-500 mb-4">Something went wrong!</h2>
                    <p className="mb-4 text-gray-400 max-w-md text-center">
                        {error.message || "An unexpected error occurred."}
                    </p>
                    <div className="p-4 bg-gray-900 rounded-md mb-6 overflow-auto max-w-full w-[600px] border border-gray-800">
                        <code className="text-xs text-red-300 font-mono">
                            {error.stack}
                        </code>
                    </div>
                    <button
                        onClick={() => reset()}
                        className="px-6 py-2 bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
                    >
                        Try again
                    </button>
                </div>
            </body>
        </html>
    );
}
