import { useEffect, useState } from "react";

import { getStoredTheme, readCachedTheme, setStoredTheme, type Theme } from "@/lib/storage";

const darkScheme = window.matchMedia("(prefers-color-scheme: dark)");

export function useTheme() {
  // Matches what public/theme-init.js applied before the first paint.
  const [theme, setTheme] = useState<Theme>(readCachedTheme);

  useEffect(() => {
    void getStoredTheme().then(setTheme);
  }, []);

  useEffect(() => {
    function applyTheme() {
      const isDark = theme === "system" ? darkScheme.matches : theme === "dark";
      document.documentElement.classList.toggle("dark", isDark);
    }

    applyTheme();
    if (theme !== "system") {
      return;
    }
    darkScheme.addEventListener("change", applyTheme);
    return () => darkScheme.removeEventListener("change", applyTheme);
  }, [theme]);

  function changeTheme(nextTheme: Theme) {
    setTheme(nextTheme);
    void setStoredTheme(nextTheme);
  }

  return { theme, changeTheme };
}
