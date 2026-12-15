export const DATE_FORMATS = ["full", "long", "short", "mdy", "dmy", "ymd"] as const;
export type DateFormat = (typeof DATE_FORMATS)[number];
export type TimeFormat = "12h" | "24h";

export type DisplaySettings = {
  showTime: boolean;
  /** Applies to the clock and to event times. */
  timeFormat: TimeFormat;
  /** Only affects the clock, and only in 12-hour format. */
  showAmPm: boolean;
  showDate: boolean;
  dateFormat: DateFormat;
};

export function getDefaultDisplaySettings(): DisplaySettings {
  const { hour12 } = new Intl.DateTimeFormat([], { hour: "numeric" }).resolvedOptions();
  return {
    showTime: true,
    timeFormat: hour12 ? "12h" : "24h",
    showAmPm: true,
    showDate: true,
    dateFormat: "full"
  };
}

export function formatClockTime(date: Date, { timeFormat, showAmPm }: DisplaySettings) {
  const parts = new Intl.DateTimeFormat([], {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: timeFormat === "12h" ? "h12" : "h23"
  }).formatToParts(date);
  return parts
    .filter((part) => showAmPm || part.type !== "dayPeriod")
    .map((part) => part.value)
    .join("")
    .trim();
}

export function formatEventTime(date: Date, timeFormat: TimeFormat) {
  return date.toLocaleTimeString(
    [],
    timeFormat === "12h"
      ? { hour: "numeric", minute: "2-digit", hourCycle: "h12" }
      : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }
  );
}

export function formatDate(date: Date, dateFormat: DateFormat) {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  switch (dateFormat) {
    case "full":
      return date.toLocaleDateString([], {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
      });
    case "long":
      return date.toLocaleDateString([], { month: "long", day: "numeric", year: "numeric" });
    case "short":
      return date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    case "mdy":
      return `${month}/${day}/${year}`;
    case "dmy":
      return `${day}/${month}/${year}`;
    case "ymd":
      return `${year}-${month}-${day}`;
  }
}
