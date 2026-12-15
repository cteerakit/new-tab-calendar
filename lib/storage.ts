import { DATE_FORMATS, getDefaultDisplaySettings, type DisplaySettings } from "./display";
import type { Calendar, CalendarEvent } from "./events";

export type Theme = "system" | "light" | "dark";

const THEME_KEY = "theme_preference";
const DISPLAY_SETTINGS_KEY = "display_settings_v1";
const SELECTED_CALENDAR_IDS_KEY = "selected_calendar_ids_v1";
const SYNC_RANGE_DAYS_KEY = "sync_range_days_v1";
const EVENTS_CACHE_KEY = "cached_events_v3";
const EVENTS_CACHE_TS_KEY = "cached_events_ts_v3";
const EVENTS_CACHE_SELECTION_KEY = "cached_events_selected_ids_v3";
const EVENTS_CACHE_RANGE_KEY = "cached_events_sync_range_v1";

export const SYNC_RANGE_DAY_OPTIONS = [7, 14, 30];
export const DEFAULT_SYNC_RANGE_DAYS = 14;

// --- Preferences (chrome.storage.local) ---

function normalizeTheme(value: unknown): Theme {
  return value === "light" || value === "dark" ? value : "system";
}

/** Copy of the saved theme in localStorage, readable synchronously before the first paint. */
export function readCachedTheme(): Theme {
  try {
    return normalizeTheme(localStorage.getItem(THEME_KEY));
  } catch {
    return "system";
  }
}

function writeCachedTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Only costs a flash of the wrong theme on the next load.
  }
}

export async function getStoredTheme(): Promise<Theme> {
  const data = await chrome.storage.local.get([THEME_KEY]);
  const theme = normalizeTheme(data[THEME_KEY]);
  writeCachedTheme(theme);
  return theme;
}

export async function setStoredTheme(theme: Theme) {
  writeCachedTheme(theme);
  await chrome.storage.local.set({ [THEME_KEY]: theme });
}

function normalizeSyncRangeDays(value: unknown) {
  const parsed = Number(value);
  return SYNC_RANGE_DAY_OPTIONS.includes(parsed) ? parsed : DEFAULT_SYNC_RANGE_DAYS;
}

export async function getStoredSyncRangeDays() {
  const data = await chrome.storage.local.get([SYNC_RANGE_DAYS_KEY]);
  return normalizeSyncRangeDays(data[SYNC_RANGE_DAYS_KEY]);
}

export async function setStoredSyncRangeDays(days: number) {
  await chrome.storage.local.set({ [SYNC_RANGE_DAYS_KEY]: normalizeSyncRangeDays(days) });
}

function toIdList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id) => typeof id === "string" && id) : [];
}

function normalizeIdList(ids: string[]) {
  return [...ids].sort((a, b) => a.localeCompare(b));
}

export function sameIdList(a: string[], b: string[]) {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

export async function setStoredSelectedCalendarIds(calendarIds: string[]) {
  await chrome.storage.local.set({ [SELECTED_CALENDAR_IDS_KEY]: normalizeIdList(calendarIds) });
}

function getDefaultSelectedCalendarIds(calendars: Calendar[]) {
  const calendar =
    calendars.find((c) => c.primary) ?? calendars.find((c) => c.selected) ?? calendars[0];
  return calendar ? [calendar.id] : [];
}

/** Stored selection limited to calendars that still exist, or a default when none do. */
export async function resolveSelectedCalendarIds(calendars: Calendar[]) {
  const availableIds = new Set(calendars.map((calendar) => calendar.id));
  const data = await chrome.storage.local.get([SELECTED_CALENDAR_IDS_KEY]);
  const storedIds = toIdList(data[SELECTED_CALENDAR_IDS_KEY]);
  const validIds = storedIds.filter((id) => availableIds.has(id));
  if (validIds.length) {
    if (validIds.length !== storedIds.length) {
      await setStoredSelectedCalendarIds(validIds);
    }
    return normalizeIdList(validIds);
  }

  const defaults = getDefaultSelectedCalendarIds(calendars);
  if (defaults.length) {
    await setStoredSelectedCalendarIds(defaults);
  }
  return defaults;
}

// --- Display settings (localStorage, so the clock is right on first paint) ---

export function readDisplaySettings(): DisplaySettings {
  const defaults = getDefaultDisplaySettings();
  try {
    const stored = JSON.parse(localStorage.getItem(DISPLAY_SETTINGS_KEY) ?? "{}");
    const toBoolean = (value: unknown, fallback: boolean) =>
      typeof value === "boolean" ? value : fallback;
    return {
      showTime: toBoolean(stored.showTime, defaults.showTime),
      timeFormat:
        stored.timeFormat === "12h" || stored.timeFormat === "24h"
          ? stored.timeFormat
          : defaults.timeFormat,
      showAmPm: toBoolean(stored.showAmPm, defaults.showAmPm),
      showDate: toBoolean(stored.showDate, defaults.showDate),
      dateFormat: DATE_FORMATS.includes(stored.dateFormat) ? stored.dateFormat : defaults.dateFormat
    };
  } catch {
    return defaults;
  }
}

export function writeDisplaySettings(settings: DisplaySettings) {
  try {
    localStorage.setItem(DISPLAY_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage is blocked, so the change only lasts until the tab closes.
  }
}

// --- Events cache (localStorage, so it can be read synchronously on first paint) ---

type EventsCache = {
  events: CalendarEvent[];
  fetchedAt: number;
  selectedIds: string[];
  syncRangeDays: number;
};

export function readCachedEvents(): EventsCache {
  const empty = {
    events: [],
    fetchedAt: 0,
    selectedIds: [],
    syncRangeDays: DEFAULT_SYNC_RANGE_DAYS
  };
  try {
    const rawEvents = localStorage.getItem(EVENTS_CACHE_KEY);
    const rawTimestamp = localStorage.getItem(EVENTS_CACHE_TS_KEY);
    const rawSelection = localStorage.getItem(EVENTS_CACHE_SELECTION_KEY);
    const rawSyncRange = localStorage.getItem(EVENTS_CACHE_RANGE_KEY);
    if (!rawEvents || !rawTimestamp || !rawSelection || !rawSyncRange) {
      return empty;
    }

    const parsedEvents = JSON.parse(rawEvents);
    const parsedSelection = JSON.parse(rawSelection);
    if (!Array.isArray(parsedEvents) || !Array.isArray(parsedSelection)) {
      return empty;
    }

    return {
      events: parsedEvents.map((event) => ({
        ...event,
        start: event.start ? new Date(event.start) : null,
        end: event.end ? new Date(event.end) : null,
        allDay: Boolean(event.allDay)
      })),
      fetchedAt: Number(rawTimestamp) || 0,
      selectedIds: normalizeIdList(toIdList(parsedSelection)),
      syncRangeDays: normalizeSyncRangeDays(rawSyncRange)
    };
  } catch {
    return empty;
  }
}

export function writeCachedEvents(
  events: CalendarEvent[],
  selectedIds: string[],
  syncRangeDays: number
) {
  localStorage.setItem(EVENTS_CACHE_KEY, JSON.stringify(events));
  localStorage.setItem(EVENTS_CACHE_TS_KEY, String(Date.now()));
  localStorage.setItem(EVENTS_CACHE_SELECTION_KEY, JSON.stringify(normalizeIdList(selectedIds)));
  localStorage.setItem(EVENTS_CACHE_RANGE_KEY, String(syncRangeDays));
}

export function clearCachedEvents() {
  localStorage.removeItem(EVENTS_CACHE_KEY);
  localStorage.removeItem(EVENTS_CACHE_TS_KEY);
  localStorage.removeItem(EVENTS_CACHE_SELECTION_KEY);
  localStorage.removeItem(EVENTS_CACHE_RANGE_KEY);
}
