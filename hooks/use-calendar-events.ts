import { useCallback, useEffect, useRef, useState } from "react";

import {
  getStoredToken,
  recoverSessionAfterUnauthorized,
  signInWithGoogle,
  signOut
} from "@/lib/auth.js";
import { fetchCalendars, fetchUpcomingEventsForCalendars } from "@/lib/calendar.js";
import { formatLoadFailureMessage, type Calendar, type CalendarEvent } from "@/lib/events";
import { fetchFeedbackUser, type FeedbackUser } from "@/lib/feedback";
import {
  clearCachedEvents,
  DEFAULT_SYNC_RANGE_DAYS,
  getStoredSyncRangeDays,
  readCachedEvents,
  resolveSelectedCalendarIds,
  sameIdList,
  setStoredSelectedCalendarIds,
  setStoredSyncRangeDays,
  writeCachedEvents
} from "@/lib/storage";

const EVENTS_CACHE_TTL_MS = 60 * 1000;
const LOADING_SPINNER_DELAY_MS = 250;
const PER_CALENDAR_LIMIT = 10;
const TOTAL_EVENTS_LIMIT = 25;

type State = {
  /** True until the first token check finishes, unless cached events show who is signed in. */
  isCheckingSession: boolean;
  isSignedIn: boolean;
  events: CalendarEvent[];
  /** Whether `events` came from a successful load, so an empty list means there are none. */
  hasLoadedEvents: boolean;
  /** Shown in place of events, or why sign-in is needed again. */
  status: string;
  /** Names the calendars that failed to load. */
  warning: string;
  calendars: Calendar[];
  selectedIds: string[];
  syncRangeDays: number;
};

const signedOutState: State = {
  isCheckingSession: false,
  isSignedIn: false,
  events: [],
  hasLoadedEvents: false,
  status: "",
  warning: "",
  calendars: [],
  selectedIds: [],
  syncRangeDays: DEFAULT_SYNC_RANGE_DAYS
};

/** Shows cached events on the first paint, before the token check finishes. */
function getInitialState(): State {
  const { events } = readCachedEvents();
  return events.length
    ? { ...signedOutState, isSignedIn: true, events, hasLoadedEvents: true }
    : { ...signedOutState, isCheckingSession: true };
}

function isUnauthorized(error: unknown) {
  return error instanceof Error && error.message === "unauthorized";
}

export function useCalendarEvents() {
  const [state, setState] = useState(getInitialState);
  const [isLoading, setIsLoading] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [feedbackProfile, setFeedbackProfile] = useState<{
    token: string;
    user: FeedbackUser | null;
  } | null>(null);
  const calendarsRef = useRef<Calendar[]>([]);
  const latestLoadRef = useRef(0);

  const load = useCallback(async ({ force = false } = {}) => {
    // Only the newest load may update the page, so a slow response can't undo a later change.
    const loadId = ++latestLoadRef.current;
    const isStale = () => loadId !== latestLoadRef.current;
    const update = (next: Partial<State>) => {
      if (!isStale()) {
        setState((current) => ({ ...current, ...next }));
      }
    };

    async function loadWithToken(token: string, skipCache: boolean) {
      if (skipCache || !calendarsRef.current.length) {
        calendarsRef.current = await fetchCalendars(token);
      }
      if (isStale()) {
        return;
      }
      const calendars = calendarsRef.current;
      const selectedIds = await resolveSelectedCalendarIds(calendars);
      const syncRangeDays = await getStoredSyncRangeDays();
      update({ calendars, selectedIds, syncRangeDays });

      if (!selectedIds.length) {
        update({
          events: [],
          hasLoadedEvents: false,
          status: "No calendars available.",
          warning: ""
        });
        return;
      }

      const cache = readCachedEvents();
      if (
        !skipCache &&
        cache.events.length &&
        Date.now() - cache.fetchedAt < EVENTS_CACHE_TTL_MS &&
        sameIdList(cache.selectedIds, selectedIds) &&
        cache.syncRangeDays === syncRangeDays
      ) {
        update({ events: cache.events, hasLoadedEvents: true, status: "", warning: "" });
        return;
      }

      const result = await fetchUpcomingEventsForCalendars(
        token,
        selectedIds,
        PER_CALENDAR_LIMIT,
        syncRangeDays
      );
      if (isStale()) {
        return;
      }
      const colors = new Map(calendars.map((c) => [c.id, c.backgroundColor]));
      const events = (result.events as CalendarEvent[])
        .slice(0, TOTAL_EVENTS_LIMIT)
        .map((event) => ({ ...event, calendarColor: colors.get(event.calendarId) || "" }));
      const warning = result.loadFailures.length
        ? formatLoadFailureMessage(result.loadFailures, calendars)
        : "";
      update({
        events,
        hasLoadedEvents: true,
        warning,
        status: events.length || warning ? "" : "No upcoming events found."
      });
      writeCachedEvents(events, selectedIds, syncRangeDays);
    }

    const token = (await getStoredToken()) as string | null;
    if (isStale()) {
      return;
    }
    setSessionToken(token);
    if (!token) {
      calendarsRef.current = [];
      clearCachedEvents();
      setState(signedOutState);
      setIsLoading(false);
      return;
    }

    update({ isCheckingSession: false, isSignedIn: true });
    const loadingTimer = setTimeout(() => {
      if (!isStale()) {
        setIsLoading(true);
      }
    }, LOADING_SPINNER_DELAY_MS);

    try {
      try {
        await loadWithToken(token, force);
      } catch (error) {
        if (!isUnauthorized(error) || isStale()) {
          throw error;
        }
        const freshToken = (await recoverSessionAfterUnauthorized()) as string | null;
        if (!freshToken || isStale()) {
          throw error;
        }
        setSessionToken(freshToken);
        await loadWithToken(freshToken, true);
      }
    } catch (error) {
      if (isStale()) {
        return;
      }
      if (isUnauthorized(error)) {
        setSessionToken(null);
        calendarsRef.current = [];
        clearCachedEvents();
        setState({ ...signedOutState, status: "Session expired. Sign in again." });
        await signOut();
        return;
      }
      update({
        events: [],
        hasLoadedEvents: false,
        status: "Could not load events. Try refreshing.",
        warning: ""
      });
    } finally {
      clearTimeout(loadingTimer);
      if (!isStale()) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!sessionToken) return;
    const controller = new AbortController();
    void fetchFeedbackUser(sessionToken, controller.signal)
      .then((user) => {
        if (!controller.signal.aborted) setFeedbackProfile({ token: sessionToken, user });
      })
      .catch(() => {
        if (!controller.signal.aborted) setFeedbackProfile({ token: sessionToken, user: null });
      });
    return () => controller.abort();
  }, [sessionToken]);

  async function signIn() {
    setIsSigningIn(true);
    setState((current) => ({ ...current, status: "" }));
    try {
      await signInWithGoogle();
      setState((current) => ({ ...current, isSignedIn: true, status: "Loading events…" }));
      await load({ force: true });
    } catch (error) {
      const status =
        error instanceof Error ? `Sign-in failed: ${error.message}` : "Sign-in failed.";
      setState((current) => ({ ...current, status }));
    } finally {
      setIsSigningIn(false);
    }
  }

  async function toggleCalendar(id: string, isSelected: boolean) {
    const others = state.selectedIds.filter((selectedId) => selectedId !== id);
    const selectedIds = isSelected ? [...others, id] : others;
    setState((current) => ({ ...current, selectedIds }));
    await setStoredSelectedCalendarIds(selectedIds);
    await load({ force: true });
  }

  async function setSyncRangeDays(syncRangeDays: number) {
    setState((current) => ({ ...current, syncRangeDays }));
    await setStoredSyncRangeDays(syncRangeDays);
    await load({ force: true });
  }

  return {
    ...state,
    isLoading,
    isSigningIn,
    feedbackUser: sessionToken && feedbackProfile?.token === sessionToken ? feedbackProfile.user : null,
    refresh: () => load({ force: true }),
    signIn,
    toggleCalendar,
    setSyncRangeDays
  };
}
