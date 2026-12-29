# Focused Playwright checks

Use `run-code` when a browser check needs a sequence of locator actions or measurements. Pass a single function expression receiving `page`. Keep imports and module setup in a test file. Use a single argument for the function.

```powershell
pnpm exec playwright-cli -s=ordero-check run-code "async page => {
  const trail = page.getByRole('navigation', { name: 'Breadcrumb' });
  await trail.waitFor({ state: 'visible' });
  return trail.getByRole('link').allTextContents();
}"
```

For Store's fixed action bars, resize the page, scroll the final field into view and compare the field and named complementary region's bounding boxes. Follow with a keyboard interaction to verify reachability. For overlay focus, check the focused control after opening and after closing the editor.

Prefer locator readiness and request waits to arbitrary delays. Preserve the original error if a locator times out. A timeout may indicate missing hydration, a hidden control or a stale selector. Transfer repeatable assertions to the app's Playwright spec.
