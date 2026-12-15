# New Tab Calendar

A Chrome extension that replaces the new tab page with the time, the date, and your upcoming Google Calendar events.

[Website](https://new-tab-calendar.teerakit.com) · [Install from the Chrome Web Store](https://chromewebstore.google.com/detail/new-tab-calendar/anpfninbojfdndpakcljmlepdlmgmpdk) · [Privacy policy](https://new-tab-calendar.teerakit.com/privacy.html) · [Sponsor](https://github.com/sponsors/cteerakit)

## Features

- Today's and upcoming events, grouped by day, from the Google Calendars you choose
- Events for the next 7, 14, or 30 days
- Links to join Google Meet, open a location in Google Maps, or open the event in Google Calendar
- 12-hour or 24-hour time, several date formats, and options to hide the time or date
- System, light, and dark themes
- Read-only calendar access, with settings and cached events stored in your browser

The time and date work without signing in.

## Development

Built with [WXT](https://wxt.dev) (Manifest V3), React, Tailwind CSS, and [shadcn/ui](https://ui.shadcn.com) (Base UI). Sign-in uses `chrome.identity.getAuthToken`, and events come from the Google Calendar API.

### Files

- `wxt.config.js`: manifest settings, permissions, and the Chrome OAuth client ID
- `entrypoints/newtab/`: new tab page (`index.html`, `style.css`, `main.tsx`, `App.tsx`)
- `components/`: page components; `components/ui/` holds the shadcn/ui ones
- `hooks/`: calendar loading, theme, and display settings state
- `lib/auth.js`: OAuth flow
- `lib/calendar.js`: Google Calendar API requests (list calendars + fetch events)
- `lib/display.ts`: time and date formats
- `lib/events.ts`, `lib/storage.ts`: event formatting, saved settings, and the events cache
- `components.json`: shadcn/ui settings
- `lib/toolbar-icon.ts`: switches the toolbar icon with the browser's light/dark theme
- `public/theme-init.js`: applies the theme before the first paint
- `public/icons/`: transparent favicon and toolbar icons (black on light, white on dark), and white-background manifest icons for the store and extensions page
- `icons/`: icon sources and 512px exports, transparent or with a white background (not shipped)
- `docs/`: GitHub Pages site (`index.html`, `privacy.html`, `404.html`, `style.css`, `CNAME`)

The extension version comes from `package.json`.

### Commands

Requires Node 22 or later and the [Infisical CLI](https://infisical.com/docs/cli/overview), 0.43.145 or later. Run `infisical login` once before using the scripts.

`dev` runs with the Infisical `dev` environment; `build` and `zip` use `prod`. The project is set in `.infisical.yaml`. With a machine identity token (`INFISICAL_TOKEN`), also set `INFISICAL_PROJECT_ID`. To skip Infisical, run WXT directly, e.g. `npx wxt build`.

- `npm install`: install dependencies
- `npm run dev`: dev server with hot reload, output in `.output/chrome-mv3-dev`
- `npm run build`: production build in `.output/chrome-mv3`
- `npm run zip`: Chrome Web Store package in `.output/`
- `npm run typecheck`: check TypeScript types

The shadcn CLI only recognizes projects with a Vite config file, which WXT does not use. To run `npx shadcn@latest add <component>`, create a temporary `vite.config.ts` containing `export default {};`, then delete it.

Add `-- -b edge` or `-- -b firefox` to target another browser. Those builds are work in progress: Google sign-in only works in Chrome so far.

## Setup

1. Create a Google Cloud project.
2. Enable the **Google Calendar API**.
3. Configure OAuth consent screen.
4. Create OAuth credentials in Google Cloud:
   - Type must be **Chrome extension** (not “Web application” or “Desktop”). `chrome.identity.getAuthToken` only accepts a Chrome-extension OAuth client for your add-on’s ID.
   - **Extension ID**: On `chrome://extensions` (Developer mode on), copy the **ID** string for this extension and paste it into the credential form. It must match exactly—if you change the unpacked folder or remove the manifest `key`, the ID can change and the old client ID will fail with `bad client id`.
   - Note for Chrome Web Store submissions: the Web Store–signed extension can have a different ID than your local `Load unpacked` install. After you install the *published* (or draft) Web Store version, copy its `chrome://extensions` ID and create/update the OAuth client using that ID.
5. In [`wxt.config.js`](wxt.config.js), set `CHROME_OAUTH_CLIENT_ID` to the **Chrome extension** client ID Google shows (ends in `.apps.googleusercontent.com`).

### Chrome Web Store listing vs `Load unpacked`

For an extension **already on the Chrome Web Store**, Google recommends **not** putting a `key` field in the manifest. The store keeps a fixed extension ID for your listing.

The OAuth client’s **Item ID** in Google Cloud must match `chrome.runtime.id` for the install you are testing. For this product, the Web Store extension ID (and the Item ID on your OAuth client) is:

`anpfninbojfdndpakcljmlepdlmgmpdk`

If you previously added a manifest `key` from another machine or an old package, it can imply a **different** extension ID than the live listing. That mismatch breaks `chrome.identity.getAuthToken` (often reported as OAuth failures). This repo omits `key` so store updates stay aligned with the listing.

**Local development:** `Load unpacked` without `key` usually gives an ID that is **not** `anpfninbojfdndpakcljmlepdlmgmpdk`, so sign-in with the production OAuth client will fail. Test sign-in with the **Web Store–installed** build, or set up a dev client:

1. Run `npm run dev` and copy the extension ID from `chrome://extensions`. The ID depends on the folder path, so it changes if you move the project.
2. In Google Cloud, create another **Chrome extension** OAuth client with that ID.
3. Save its client ID as `DEV_CHROME_OAUTH_CLIENT_ID` in the Infisical `dev` environment, or in a `.env.development.local` file (ignored by Git) if you run `npx wxt` without Infisical. Then restart the dev server.

Only the dev server uses this value. `build` and `zip` always use `CHROME_OAUTH_CLIENT_ID`.

### Before Chrome Web Store upload

Ensure `CHROME_OAUTH_CLIENT_ID` in [`wxt.config.js`](wxt.config.js) matches your Google Cloud **Chrome extension** client, and raise `version` in `package.json`. Then run `npm run zip`.

### If sign-in says `bad client id`

- You almost certainly used a **Web** (or other) client ID, or a Chrome-extension client tied to a **different** extension ID.
- Fix: create a **new** OAuth client ID of type **Chrome extension**, enter the current extension ID from `chrome://extensions`, replace `CHROME_OAUTH_CLIENT_ID` in `wxt.config.js` with the new value, then rebuild and reload the extension.

### If sign-in says `deleted_client`

- The OAuth credential is commonly deleted/disabled in Google Cloud, or it was created for a different extension ID than the one currently installed.
- Fix: create a NEW OAuth client ID of type **Chrome extension** for the installed extension (use the `chrome://extensions` ID for the Web Store-installed version), update `CHROME_OAUTH_CLIENT_ID` in `wxt.config.js`, and re-upload a new store package.

## Load extension

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Run `npm run build`, then select `.output/chrome-mv3`.
5. Open a new tab.

## Permissions used

- `identity`: Google OAuth sign-in flow
- `storage`: Settings and cached events (Google tokens are cached by Chrome for the `identity` API)
- `https://www.googleapis.com/*`: Calendar API calls, and your Google profile for the feedback form

## Notes

- The extension requests these Google OAuth scopes:
  - `https://www.googleapis.com/auth/calendar.readonly`: list calendars and read events
  - `https://www.googleapis.com/auth/userinfo.profile` and `https://www.googleapis.com/auth/userinfo.email`: prefill the feedback form with your name and email
- The feedback form is hosted by [Shipped](https://shipped.tools) and loads only when you open it. If you are signed in, it receives your name and email.
- Google access tokens are held in Chrome’s identity cache; sign-out revokes and clears that cache.
- Token refresh is handled by Chrome when you call `getAuthToken` with `interactive: false`.
- Use the settings button at the bottom right to pick a theme (system by default, light, or dark) and, when signed in, choose which calendars sync.
- Use the same settings drawer to show or hide the time, date, and AM/PM, and to pick the time (12/24-hour) and date formats. The time format also applies to event times.
- Use the same settings drawer to set how far ahead events are synced (7/14/30 days).
