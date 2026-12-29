// Makes Next.js report a compilation error if client code imports this module.
import 'server-only';

import { createLocalization } from '@ordero/localization';
import { cookies } from 'next/headers';
import {
  DEFAULT_STORE_LOCALE,
  isStoreLocale,
  STORE_LOCALE_COOKIE,
  STORE_TIME_ZONE,
} from '@/lib/localization/config';

export const getStoreLocale = async () => {
  const value = (await cookies()).get(STORE_LOCALE_COOKIE)?.value;

  return isStoreLocale(value) ? value : DEFAULT_STORE_LOCALE;
};

export const getStoreLocalization = async () =>
  createLocalization({
    locale: await getStoreLocale(),
    timeZone: STORE_TIME_ZONE,
  });
