import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';

import AssetPreloader from '@/components/AssetPreloader';
import ConvexClientProvider from '@/components/ConvexClientProvider';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'I Said The Chess',
  description: 'A customizable chess app with custom pieces and boards',
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/assets/app-logo.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'I Said The Chess',
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: 'website',
    siteName: 'I Said The Chess',
    title: 'I Said The Chess',
    description: 'A customizable chess app with custom pieces and boards',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ConvexClientProvider>
          <AssetPreloader />
          {children}
        </ConvexClientProvider>
      </body>
    </html>
  );
}
