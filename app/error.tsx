'use client';

import { useEffect } from 'react';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="text-gray-400">The page could not be displayed. Please try again.</p>
      <button onClick={reset} className="px-4 py-2 rounded-lg glass-card hover:opacity-80">
        Try again
      </button>
    </main>
  );
}
