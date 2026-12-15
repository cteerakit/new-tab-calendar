import { defineConfig } from "wxt";

// "Chrome extension" OAuth client, tied to the Web Store extension ID (see README).
const CHROME_OAUTH_CLIENT_ID =
  "680388862326-tg94r9nmcl8m5gjk20fl6hchink2j0nh.apps.googleusercontent.com";

export default defineConfig({
  imports: false,
  manifest: ({ browser, command }) => {
    const connectSrc = ["'self'", "https://www.googleapis.com", "https://oauth2.googleapis.com"];
    const styleSrc = ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"];
    if (command === "serve") {
      // Dev server styles and hot-reload socket. Never included in production builds.
      styleSrc.push("http://localhost:*");
      connectSrc.push("http://localhost:*", "ws://localhost:*");
    }

    return {
      name: "New Tab Calendar",
      description: "Replaces new tab with time, date, and upcoming Google Calendar events.",
      icons: {
        16: "icons/icon16.png",
        48: "icons/icon48.png",
        128: "icons/icon128.png"
      },
      permissions: ["identity", "storage"],
      host_permissions: ["https://www.googleapis.com/*"],
      content_security_policy: {
        extension_pages: [
          "script-src 'self'",
          "object-src 'self'",
          `style-src ${styleSrc.join(" ")}`,
          "font-src 'self' https://fonts.gstatic.com",
          `connect-src ${connectSrc.join(" ")}`
        ].join("; ")
      },
      // chrome.identity.getAuthToken reads this; other browsers don't support it.
      ...(browser === "chrome" && {
        oauth2: {
          client_id: CHROME_OAUTH_CLIENT_ID,
          scopes: ["https://www.googleapis.com/auth/calendar.readonly"]
        }
      })
    };
  }
});
