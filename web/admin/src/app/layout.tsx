import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NEXORA Admin Dashboard',
  description: 'Operations center for riders, drivers, and fleet management.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface text-slate-100">
        {children}
      </body>
    </html>
  );
}
