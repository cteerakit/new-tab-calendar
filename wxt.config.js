import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

// "Chrome extension" OAuth client, tied to the Web Store extension ID (see README).
const CHROME_OAUTH_CLIENT_ID =
  "680388862326-tg94r9nmcl8m5gjk20fl6hchink2j0nh.apps.googleusercontent.com";

export default defineConfig({
  imports: false,
  modules: ["@wxt-dev/module-react"],
  vite: () => ({ plugins: [tailwindcss()] }),
  manifest: ({ browser, command }) => {
    // Unpacked dev builds have their own extension ID, so they need their own OAuth client.
    // Read here, not at the top of the file, because WXT loads .env files after this module.
    const devClientId = command === "serve" && process.env.DEV_CHROME_OAUTH_CLIENT_ID;
    if (command === "serve" && browser === "chrome" && !devClientId) {
      console.warn("DEV_CHROME_OAUTH_CLIENT_ID is not set, so Google sign-in will fail (see README).");
    }
    const connectSrc = ["'self'", "https://www.googleapis.com", "https://oauth2.googleapis.com"];
    const styleSrc = ["'self'", "'unsafe-inline'"];
    const fontSrc = ["'self'"];
    if (command === "serve") {
      // Dev server styles, fonts, and hot-reload socket. Never included in production builds.
      styleSrc.push("http://localhost:*");
      fontSrc.push("http://localhost:*");
      connectSrc.push("http://localhost:*", "ws://localhost:*");
    }

    return {
      name: "New Tab Calendar",
      description: "Replaces new tab with time, date, and upcoming Google Calendar events.",
      icons: {
        16: "icons/icon16.png",
        32: "icons/icon32.png",
        48: "icons/icon48.png",
        128: "icons/icon128.png"
      },
      // Needed for chrome.action.setIcon (see lib/toolbar-icon.ts).
      action: {
        default_icon: {
          16: "icons/icon16.png",
          32: "icons/icon32.png"
        }
      },
      permissions: ["identity", "storage"],
      host_permissions: ["https://www.googleapis.com/*"],
      content_security_policy: {
        extension_pages: [
          "script-src 'self'",
          "frame-src https://shipped.tools",
          "object-src 'self'",
          `style-src ${styleSrc.join(" ")}`,
          `font-src ${fontSrc.join(" ")}`,
          `connect-src ${connectSrc.join(" ")}`
        ].join("; ")
      },
      // chrome.identity.getAuthToken reads this; other browsers don't support it.
      ...(browser === "chrome" && {
        oauth2: {
          client_id: devClientId || CHROME_OAUTH_CLIENT_ID,
          scopes: [
            "https://www.googleapis.com/auth/calendar.readonly",
            "https://www.googleapis.com/auth/userinfo.profile",
            "https://www.googleapis.com/auth/userinfo.email"
          ]
        }
      })
    };
  }
});
