'use server';

import { cookies } from 'next/headers';
import { isStoreLocale, STORE_LOCALE_COOKIE } from '@/lib/localization/config';

export const setStoreLocale = async (locale: string) => {
  if (!isStoreLocale(locale)) {
    throw new Error('Unsupported store locale.');
  }

  (await cookies()).set(STORE_LOCALE_COOKIE, locale, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
};
