import { ThemeModeScript } from '@ordero/ui';
import type { Metadata } from 'next';
import { Barlow, Public_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { AppProviders } from './AppProviders';
import './globals.css';

const publicSans = Public_Sans({
  variable: '--font-public-sans',
  subsets: ['latin'],
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
});

const barlow = Barlow({
  variable: '--font-barlow',
  subsets: ['latin'],
  display: 'swap',
  weight: ['700', '800'],
});

export const metadata: Metadata = {
  title: 'Ordero admin',
  description: 'Ordero admin',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeModeScript />
      </head>
      <body className={`${publicSans.variable} ${barlow.variable} antialiased`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
