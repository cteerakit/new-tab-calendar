import { useNow } from "@/hooks/use-now";
import { getDayKey } from "@/lib/events";
import { cn } from "@/lib/utils";

/** Monday to Sunday of the current week. */
export function WeekStrip() {
  const now = useNow();
  // getDay() counts from Sunday, so shift it to count from Monday.
  const daysSinceMonday = (now.getDay() + 6) % 7;
  const days = Array.from(
    { length: 7 },
    (_, index) =>
      new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysSinceMonday + index)
  );

  return (
    <ol aria-label="This week" className="grid w-full max-w-md grid-cols-7">
      {days.map((day, index) => {
        const isToday = index === daysSinceMonday;
        return (
          <li
            key={getDayKey(day)}
            aria-current={isToday ? "date" : undefined}
            className="flex flex-col items-center gap-2"
          >
            <span className="text-xs font-medium text-muted-foreground">
              {day.toLocaleDateString([], { weekday: "short" })}
            </span>
            <span
              className={cn(
                "grid size-10 place-items-center rounded-full text-base font-medium tabular-nums",
                isToday && "bg-foreground text-background light:bg-primary light:text-primary-foreground"
              )}
            >
              {day.getDate()}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
