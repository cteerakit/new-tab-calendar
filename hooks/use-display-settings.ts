import { useState } from "react";

import type { DisplaySettings } from "@/lib/display";
import { readDisplaySettings, writeDisplaySettings } from "@/lib/storage";

export function useDisplaySettings() {
  const [display, setDisplay] = useState(readDisplaySettings);

  function changeDisplay(changes: Partial<DisplaySettings>) {
    const next = { ...display, ...changes };
    setDisplay(next);
    writeDisplaySettings(next);
  }

  return { display, changeDisplay };
}
