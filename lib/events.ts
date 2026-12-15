import { formatEventTime, type TimeFormat } from "./display";

export type CalendarEvent = {
  id: string;
  summary: string;
  location: string;
  htmlLink: string;
  meetLink: string;
  start: Date | null;
  /** Exclusive: an all-day event ends at midnight after its last day. */
  end: Date | null;
  allDay: boolean;
  calendarId: string;
  calendarSummary: string;
  calendarColor?: string;
};

export type Calendar = {
  id: string;
  summary: string;
  primary: boolean;
  backgroundColor: string;
  selected: boolean;
};

export type LoadFailure = { calendarId: string; message: string };

export function getDayKey(date: Date | null) {
  if (!date || Number.isNaN(date.getTime())) {
    return "unknown";
  }
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Groups consecutive events on the same day. Expects events sorted by start. */
export function groupEventsByDay(events: CalendarEvent[]) {
  const groups: { key: string; events: CalendarEvent[] }[] = [];
  for (const event of events) {
    const key = getDayKey(event.start);
    const lastGroup = groups.at(-1);
    if (lastGroup?.key === key) {
      lastGroup.events.push(event);
    } else {
      groups.push({ key, events: [event] });
    }
  }
  return groups;
}

/** Events that started on an earlier day count as today: only unfinished events are loaded. */
export function partitionEventsTodayAndUpcoming(events: CalendarEvent[]) {
  const todayKey = getDayKey(new Date());
  return {
    today: events.filter((event) => getDayKey(event.start) <= todayKey),
    upcoming: events.filter((event) => getDayKey(event.start) > todayKey)
  };
}

export function formatDayDate(date: Date) {
  return {
    weekday: date.toLocaleDateString([], { weekday: "short" }),
    day: date.getDate(),
    month: date.toLocaleDateString([], { month: "short" })
  };
}

export function formatEventTimeLabel(event: CalendarEvent, timeFormat: TimeFormat) {
  if (!event.start) {
    return "Time TBD";
  }
  if (event.allDay) {
    return "All day";
  }
  return formatEventTime(event.start, timeFormat);
}

/** The end time, or the last day when the event runs past the day it starts. Empty if neither applies. */
export function formatEventEndLabel(event: CalendarEvent, timeFormat: TimeFormat) {
  if (!event.start || !event.end || event.end <= event.start) {
    return "";
  }
  // Just before the end, so an event that ends at midnight doesn't count as reaching the next day.
  const lastMoment = new Date(event.end.getTime() - 1);
  if (getDayKey(lastMoment) !== getDayKey(event.start)) {
    return `to ${lastMoment.toLocaleDateString([], { month: "short", day: "numeric" })}`;
  }
  return event.allDay ? "" : formatEventTime(event.end, timeFormat);
}

export function googleMapsSearchUrlForLocation(location: string) {
  const params = new URLSearchParams({ api: "1", query: location });
  return `https://www.google.com/maps/search/?${params}`;
}

export function formatLoadFailureMessage(loadFailures: LoadFailure[], calendars: Calendar[]) {
  const idToName = new Map(calendars.map((c) => [c.id, c.summary]));
  const names = loadFailures.map((f) => idToName.get(f.calendarId) || f.calendarId);
  if (names.length === 1) {
    return `Could not load calendar: ${names[0]}.`;
  }
  return `Could not load some calendars: ${names.join(", ")}.`;
}
