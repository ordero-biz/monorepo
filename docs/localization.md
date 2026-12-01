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
are configured in `src/lib/localization/config.ts`: `en-US` and `uk-UA`,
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
Existing hardcoded formatters are not automatically intercepted by context.
Store money displays use `CurrencyValue` from `src/lib/components/CurrencyValue`,
which reads `formatCurrency` from context. Each caller explicitly passes
`currency="USD"`. The component returns formatted text without adding layout or
styling. Table columns can remain hoisted or memoized because their currency
cells subscribe to locale changes directly. The old `formatMoney` helper has
been removed.

## NumericField

`NumericField` from `@ordero/ui` consumes the localization provider and composes
TextField. Its public values and callbacks use `number | undefined` (`undefined`
means empty). It supports controlled `value` and uncontrolled `defaultValue`,
plus the existing field label, helper/error, icon, adornment, size, and variant
props. This is the stable numeric input; the legacy implementation has been removed.

The store uses NumericField for transfer quantities, supply quantities, and supply unit
prices in their shared create/update forms. Quantities accept positive numbers
with up to 3 decimal places;
unit prices retain the existing nonnegative finite-number validation. Form
values use `number | undefined`, including supply defaults, totals, conflict
comparisons, and create/update normalization. Numeric-looking identifiers
(barcodes, phone numbers, tax IDs, document numbers) remain text inputs.

```tsx
<NumericField
  label="Amount"
  value={amount}
  onValueChange={setAmount}
  maxFractionDigits={2}
/>
```

The input shows locale-formatted grouping when unfocused and removes grouping
while focused. It preserves intermediate decimal separators and trailing zeros
while editing, then formats the numeric value on blur. A sign or decimal-only
draft restores the last numeric value on blur. Locale/configuration changes
reformat that value directly, including while focused, without parsing the old
draft using new separators. External controlled updates replace the draft.

`maxFractionDigits` and `allowNegative` constrain new entry. They never round,
truncate, clamp, or otherwise mutate populated application values. Extra
fractional digits are rejected, rather than truncated. Native form serialization
still reads the text input; application forms should use the numeric callback
value for API payloads.

The package root exports `createNumberInput({ locale, numberingSystem,
allowNegative, maxFractionDigits })`. A localization instance also exposes a
locale-bound `createNumberInput(options)`. React consumers can call
`useNumberInput(options)` to obtain a stable instance from context.

The input service exposes `format(value, focused?)` and `parse(text)`. Parsing
returns `empty`, `partial`, `valid`, or `invalid`; accepted results include an
ungrouped editing string, and numeric drafts include their JS number value.
Symbols and digits come from Intl; the parser does not detect another locale.
It accepts ungrouped input and canonical grouping emitted by Intl for the
configured locale. Grouped integers are validated before separators are removed.
Whitespace must match the locale's exact grouping symbol (including NBSP).
Exponent notation, currency/unit symbols, arbitrary whitespace, unknown digits,
malformed grouping, and non-finite results are rejected.

Pastes must contain a complete valid number. The resulting text at the current
selection may remain a valid partial draft. Unsupported clipboard content is
rejected as a whole, preserving the field value. For ambiguous text such as
`1,234`, only the configured locale determines its meaning.

## Shared field styles

`packages/ui/src/lib/fieldStyles.ts` owns frame radius/padding, fixed and growing
heights, and outlined/filled hover, active, disabled, and invalid appearance.
Input (and therefore TextField and NumericField), Combobox, and Select all
consume these styles. Component-specific layout and popup styling remain local.
The shared stylesheet and Storybook explicitly include this module in Tailwind
source scanning. New fields should compose existing controls or reuse this
module instead of copying the frame and state classes.
