/**
 * Inline `<head>` script that applies the stored theme before first paint
 * (default: dark, ignores prefers-color-scheme). BaseLayout.astro renders it verbatim.
 *
 * Its SHA-256 is pinned in the Content-Security-Policy (`THEME_SCRIPT_HASH` in
 * src/lib/security-headers.ts and the copy in public/_headers). Changing a single
 * character here changes the hash: tests/security-headers.test.ts fails until both are updated.
 */
export const THEME_SCRIPT = `(() => {
  let theme = "dark";
  try {
    const stored = localStorage.getItem("theme");
    if (stored === "light" || stored === "dark") theme = stored;
  } catch {
    // Storage unavailable: keep the default.
  }
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
})();`;
