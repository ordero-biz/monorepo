import { ThemeModeScript } from '@ordero/ui';
import type { Metadata } from 'next';
import { Barlow, Public_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { getStoreLocale } from '@/lib/server/localization/server';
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
  title: 'Ordero',
  description: 'Ordero store',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const locale = await getStoreLocale();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeModeScript />
      </head>
      <body className={`${publicSans.variable} ${barlow.variable} antialiased`}>
        <AppProviders locale={locale}>{children}</AppProviders>
      </body>
    </html>
  );
}
