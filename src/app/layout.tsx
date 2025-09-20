import { ConvexProvider, ConvexReactClient } from 'convex/react';
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const convex = new ConvexReactClient(process.env['NEXT_PUBLIC_CONVEX_URL']!);

export const metadata: Metadata = {
  title: 'I Said The Chess',
  description: 'A customizable chess app with custom pieces and boards',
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
        <ConvexProvider client={convex}>{children}</ConvexProvider>
      </body>
    </html>
  );
}
