import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'NEXORA Admin Command',
  description: 'Futuristic operations center for the next-generation mobility platform.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface text-slate-100">
        <div className="app-shell">
          <header className="site-header">
            <div className="brand-shell">
              <div className="brand-mark">N</div>
              <div>
                <p className="brand-name">NEXORA</p>
                <p className="brand-tag">Admin Command</p>
              </div>
            </div>
            <nav className="site-nav">
              <Link href="/">Home</Link>
              <Link href="/login">Login</Link>
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/rides">Rides</Link>
              <Link href="/drivers">Drivers</Link>
              <Link href="/settings">Settings</Link>
            </nav>
          </header>
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}
