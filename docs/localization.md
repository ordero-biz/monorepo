# Localization

`@ordero/localization` wraps native Intl formatting without depending on Next.js
or application settings. Its root entry point is safe in server and browser
code. The `/react` entry point exports `LocalizationProvider` and
`useLocalization` for Client Components.

```tsx
import { useLocalization } from '@ordero/localization/react';

const Price = ({ value }: { value: number }) => {
  const { formatCurrency } = useLocalization();
  return <>{formatCurrency(value, { currency: 'USD' })}</>;
};
```

Outside React, create an instance explicitly:

```ts
import { createLocalization } from '@ordero/localization';

const localization = createLocalization({ locale: 'uk-UA', timeZone: 'UTC' });
localization.formatNumber(1234.5); // 1 234,5
localization.formatUnit(12, { unit: 'kilometer' });
localization.formatDateTime(new Date(), { dateStyle: 'medium' });
localization.formatDateTime(new Date(), { timeStyle: 'short' });
```

The locale is required. Time zone defaults to UTC to keep server and browser
formatting consistent. Numbering system is optional. Per-call Intl options can
override time zone, numbering system, precision, and other formatting behavior.
Currency and measurement units must be explicit; unit formatting does not
convert between units. Intl formatting can round displayed values; it does not
modify the original number. Formatter instances are cached within each service.

The React provider is controlled: changing configuration props updates its
consumers without remounting children. It does not own persistence or a locale
setter. Calling the hook outside its provider throws an explanatory error.

## Store integration

The store root layout resolves `ordero_store_locale` using async `cookies()` and
passes the validated value into its existing `AppProviders`. Supported values
are configured in `src/lib/server/localization/config.ts`: `en-US` and `uk-UA`,
with `en-US` as fallback. UI language stays English independently of the
formatting preference. The explicit time zone is UTC.

Server Components can use `getStoreLocalization()` from
`src/lib/server/localization/server.ts`. Client Components use `useLocalization()`.

A future switcher can invoke `setStoreLocale(locale)` from
`src/lib/server/localization/actions.ts` inside a React action/transition. The Server
Action validates the value and writes a persistent HttpOnly cookie. Next.js
returns the updated server UI after the cookie mutation; the provider receives
the saved locale without a separate client-side locale state or URL change.
The switcher should handle pending and failure states. No switcher UI is added
in this foundation change.

Reading cookies in the root layout makes store rendering request-dependent.
Existing hardcoded formatters are not automatically intercepted by context;
they can be migrated as their consumers adopt the shared formatting API.

## Next stage: numeric input

NumericFieldV2 and its strict locale-only input parser are intentionally deferred.
The existing NumericField is unchanged. The new input must preserve a numeric
application value, remove grouping while focused, and reject unsupported pasted
content without stripping characters or guessing a different locale.

Before implementing it, review the existing Combobox, Select, TextField, and
Input styles and extract or reuse shared field chrome for borders, focus,
invalid/disabled states, and sizing. NumericFieldV2 must not duplicate those
styles.
