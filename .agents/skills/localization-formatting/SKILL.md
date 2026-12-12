---
name: localization-formatting
description: Use @ordero/localization for number, currency, unit and date formatting or NumericField editing in Store, Platform and shared UI. Covers provider setup and Store locale persistence across server and client renders.
---

# Formatting and numeric input

Read [localization](../../../docs/localization.md) and the affected code. Store formatting preferences are independent of the English UI copy. The available service formats values. It has no translation catalog.

## Pick the correct boundary

- `packages/localization/src` owns the environment-independent Intl service. Outside React use `createLocalization({ locale, timeZone })` from `@ordero/localization`. Pass currency and units explicitly. Keep conversion and arithmetic in domain logic.
- Store Server Components can await `getStoreLocalization()` in `apps/store/src/lib/server/localization/server.ts`. The root layout resolves `getStoreLocale()` and passes it to `AppProviders`. `lib/localization/config.ts` defines `en-US` fallback, `uk-UA` and UTC. `setStoreLocale` in `lib/server/localization/actions.ts` validates and persists the HttpOnly cookie. When changing preference, handle pending and failure and let updated server props drive the controlled provider.
- Client descendants use `useLocalization()` from `@ordero/localization/react`. Store supplies the provider in its root and test setup. When introducing a consumer in Platform, wire the provider into its app and test setup. For a shared UI story that renders a locale-aware control, supply the provider in its rendering context. Never import Store server helpers into a client or another app.
- For Store money, render `<CurrencyValue currency="USD" value={amount} />` from `@/lib/components/CurrencyValue` where USD is the specified currency. A subscribing cell keeps hoisted column definitions stable. Format totals after summing numeric values. Distinguish zero, unavailable and loading.
- Preserve the required date semantics. Some existing screens use fixed UTC `lib/utils/formatDate.ts`. Use a deterministic reference for elapsed time, as `TransferDetail` passes hydrated `dataUpdatedAt` to `TransferDetailHeader`. Browser-local formatting in `docs/todos` is deferred. Avoid host defaults or independent render-time clocks during hydration.

## Numeric editing

Use `NumericField` from `@ordero/ui` with `value` and `onValueChange` typed `number | undefined`, where undefined is empty. Keep document numbers, phone numbers, barcodes and IDs as text. For custom input behavior reuse `useNumberInput` or `createNumberInput`. Let the control own intermediate strings, grouping, localized digits, separators and paste validation.

Keep `allowNegative` and `maxFractionDigits` aligned with domain validators. Supply quantities are positive with up to three fractional digits. Transfer receiving allows zero. Preserve zero prices. Entry restrictions do not clamp existing values. Validate defaults and commands separately. Use numeric values for payloads, comparisons and totals, never formatted DOM text.

Test both locales with `prepareStoreSetup({ component, props, locale })`. Cover empty versus zero, edit/blur, locale-specific paste, precision, provider updates and unchanged numeric payloads as relevant. Use `packages/localization` tests for parsing, `packages/ui/src/components/NumericField` for input behavior and feature tests for business rules.
