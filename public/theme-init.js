// Runs before the first paint so the page doesn't flash the wrong theme. A separate file because
// extension pages can't run inline scripts. Keep in step with lib/storage.ts and hooks/use-theme.ts.
(() => {
  let theme = null;
  try {
    theme = localStorage.getItem("theme_preference");
  } catch {
    // Storage is blocked, so follow the system.
  }
  const isDark =
    theme === "dark" ||
    (theme !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", isDark);
})();
