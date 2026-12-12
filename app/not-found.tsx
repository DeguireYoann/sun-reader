import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-bold">Lost in space 🛰️</h1>
      <p className="text-gray-400">This page does not exist.</p>
      <Link href="/" className="px-4 py-2 rounded-lg glass-card hover:opacity-80">
        Back to the dashboard
      </Link>
    </main>
  );
}
