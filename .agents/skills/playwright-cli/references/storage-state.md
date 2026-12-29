# Browser storage

Prefer the app's isolated test fixtures for authenticated flows. Keep ad hoc sessions in memory. Test server-owned cookies via sign-in, refresh and logout or the appropriate fixture.

When authorized to reuse a dedicated test session, run `state-save <filename>` on the named session and `state-load <filename>` in the target test session before navigating or reloading. Check the resulting UI. Use a private temporary location outside tracked files. State may contain credentials, including HttpOnly cookies. Keep it out of logs, screenshots, commits and shared artifacts.
