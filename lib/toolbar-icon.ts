const darkScheme = window.matchMedia("(prefers-color-scheme: dark)");

function updateToolbarIcon() {
  const variant = darkScheme.matches ? "dark" : "light";
  // Missing in Firefox MV2 builds, which keep the white-background manifest icon.
  void chrome.action?.setIcon({
    path: {
      16: `/icons/icon16-${variant}.png`,
      32: `/icons/icon32-${variant}.png`
    }
  });
}

/**
 * Manifest icons can't vary by theme, so swap the toolbar icon at runtime. Follows the browser's
 * color scheme, not the page's own toggle, because the toolbar is what the icon sits on.
 */
export function syncToolbarIcon() {
  updateToolbarIcon();
  darkScheme.addEventListener("change", updateToolbarIcon);
}
