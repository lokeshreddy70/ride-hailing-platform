import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: {
    template: '%s | PUSHAPKA Admin',
    default: 'PUSHAPKA — Operations Hub',
  },
  description: 'PUSHAPKA AI Mobility Platform — Enterprise Operations Dashboard',
  robots: 'noindex, nofollow',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#050510',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans antialiased bg-void text-white`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

