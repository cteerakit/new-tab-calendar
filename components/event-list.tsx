import { MapPinIcon, VideoIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { TimeFormat } from "@/lib/display";
import {
  formatDayDate,
  formatEventEndLabel,
  formatEventTimeLabel,
  getDayKey,
  googleMapsSearchUrlForLocation,
  groupEventsByDay,
  type CalendarEvent
} from "@/lib/events";
import { cn } from "@/lib/utils";

const externalLink = { target: "_blank", rel: "noopener noreferrer" };

function EventRow({ event, timeFormat }: { event: CalendarEvent; timeFormat: TimeFormat }) {
  const location = event.location.trim();
  const endLabel = formatEventEndLabel(event, timeFormat);

  return (
    <article className="relative grid content-start grid-cols-[4.25rem_3px_minmax(0,1fr)] gap-x-3 gap-y-2 px-3 py-3 transition-colors @lg:grid-cols-[4.75rem_3px_minmax(0,1fr)_auto] @lg:px-4 has-[.event-link:focus-visible]:ring-2 has-[.event-link:focus-visible]:ring-ring has-[.event-link:focus-visible]:ring-inset has-[.event-link:hover]:bg-muted/60">
      <div className="text-right leading-5 tabular-nums">
        <div className="font-medium">{formatEventTimeLabel(event, timeFormat)}</div>
        {endLabel && <div className="text-xs leading-5 text-muted-foreground">{endLabel}</div>}
      </div>
      <span
        className="rounded-full bg-blue-400"
        style={event.calendarColor ? { backgroundColor: event.calendarColor } : undefined}
        aria-hidden="true"
      />
      <div className="min-w-0 wrap-anywhere">
        <h3 className="text-base leading-5 font-medium">
          {event.htmlLink ? (
            // Stretched over the whole row, so the links below need a z-index to stay clickable.
            <a
              href={event.htmlLink}
              {...externalLink}
              className="event-link outline-none after:absolute after:inset-0"
            >
              {event.summary}
            </a>
          ) : (
            event.summary
          )}
        </h3>
        {location && (
          <a
            href={googleMapsSearchUrlForLocation(location)}
            {...externalLink}
            aria-label={`Open location in Google Maps: ${location}`}
            className="relative z-1 mt-0.5 flex w-fit max-w-full items-start gap-1 text-xs leading-5 text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            <MapPinIcon className="mt-1 size-3 shrink-0" aria-hidden="true" />
            <span className="line-clamp-2 min-w-0">{location}</span>
          </a>
        )}
      </div>
      {event.meetLink && (
        <a
          href={event.meetLink}
          {...externalLink}
          aria-label={`Join Google Meet: ${event.summary}`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "relative z-1 col-start-3 w-fit self-center @lg:col-start-4"
          )}
        >
          <VideoIcon data-icon="inline-start" aria-hidden="true" />
          Join
        </a>
      )}
    </article>
  );
}

/** One day: the date on the left, its events on the right. */
function DayCard({ events, timeFormat }: { events: CalendarEvent[]; timeFormat: TimeFormat }) {
  const start = events[0]?.start;
  const date = start ? formatDayDate(start) : null;
  const isToday = getDayKey(start ?? null) === getDayKey(new Date());

  return (
    <Card className="@container py-0 ring-inset light:shadow-sm light:shadow-foreground/5">
      <div className="flex">
        <div
          className={cn(
            "group/day w-16 shrink-0 border-r py-3 text-center text-xs font-medium text-muted-foreground @lg:w-20",
            isToday && "light:border-primary light:bg-primary light:text-primary-foreground"
          )}
          data-today={isToday || undefined}
        >
          {date && (
            <>
              <div>{date.weekday}</div>
              <div className="my-0.5 text-2xl leading-none font-semibold text-foreground tabular-nums light:group-data-today/day:text-primary-foreground">
                {date.day}
              </div>
              <div>{date.month}</div>
            </>
          )}
        </div>
        <div className="grid min-w-0 flex-1 divide-y">
          {events.map((event) => (
            <EventRow
              key={`${event.calendarId}-${event.id}`}
              event={event}
              timeFormat={timeFormat}
            />
          ))}
        </div>
      </div>
    </Card>
  );
}

export function EventList({
  title,
  events,
  timeFormat,
  emptyText
}: {
  title: string;
  events: CalendarEvent[];
  timeFormat: TimeFormat;
  emptyText: string;
}) {
  return (
    <section aria-label={title}>
      <h2 className="mb-2 text-sm font-medium text-muted-foreground">{title}</h2>
      {events.length ? (
        <ul className="grid gap-2.5">
          {groupEventsByDay(events).map((group, groupIndex) => (
            <li key={`${group.key}-${groupIndex}`}>
              <DayCard events={group.events} timeFormat={timeFormat} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      )}
    </section>
  );
}
