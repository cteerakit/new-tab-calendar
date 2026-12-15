import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { syncToolbarIcon } from "@/lib/toolbar-icon";

import { App } from "./App";

syncToolbarIcon();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
