import { CalendarCheckIcon } from "lucide-react";

/** Worded to stay true late in the day, since events that already ended are not loaded. */
export function FreeDayBanner() {
  return (
    <div
      role="status"
      className="flex shrink-0 items-center gap-3 rounded-xl bg-muted px-4 py-3 text-sm font-medium light:bg-card light:shadow-sm light:shadow-foreground/5 light:ring-1 light:ring-foreground/10 light:ring-inset"
    >
      <CalendarCheckIcon className="size-5 shrink-0 text-muted-foreground light:text-primary" aria-hidden="true" />
      Nothing left on your calendar today.
    </div>
  );
}
