import { useLayoutEffect, useRef } from "react";

import { useNow } from "@/hooks/use-now";
import { formatClockTime, formatDate, type DisplaySettings } from "@/lib/display";
import { cn } from "@/lib/utils";

// Separate thresholds prevent flicker when scrolling around the cutoff.
const COLLAPSE_AT = 32;
const EXPAND_AT = 8;

export function Clock({
  display,
  size = "default"
}: {
  display: DisplaySettings;
  size?: "default" | "hero";
}) {
  const now = useNow();
  const isHero = size === "hero";

  if (!display.showTime && !display.showDate) {
    return null;
  }

  return (
    <section
      className={cn("grid text-center", isHero ? "gap-4" : "gap-2 p-5")}
      aria-label="Current date and time"
    >
      {display.showTime && (
        <div
          className={cn(
            "font-bold tabular-nums",
            isHero
              ? "text-[clamp(3.5rem,min(15vw,24vh),10rem)] tracking-tight whitespace-nowrap"
              : "text-[clamp(2.4rem,8vw,5.2rem)]",
            // After the font size: cn drops a line height that comes before one.
            "leading-none"
          )}
        >
          {formatClockTime(now, display)}
        </div>
      )}
      {display.showDate && (
        <div className="text-[clamp(1rem,2.5vw,1.5rem)] text-muted-foreground">
          {formatDate(now, display.dateFormat)}
        </div>
      )}
    </section>
  );
}

/**
 * Sticky date/time header with expanded and compact stages.
 * Keeps an invisible expanded sizer in normal flow so shrinking never alters scrollHeight.
 */
export function StickyClock({ display }: { display: DisplaySettings }) {
  const now = useNow();
  const containerRef = useRef<HTMLDivElement>(null);
  const isVisible = display.showTime || display.showDate;

  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    let compact = element.hasAttribute("data-compact");
    const update = () => {
      const next = compact ? window.scrollY > EXPAND_AT : window.scrollY >= COLLAPSE_AT;
      if (next !== compact) {
        compact = next;
        element.toggleAttribute("data-compact", compact);
      }
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [isVisible]);

  if (!isVisible) {
    return null;
  }

  const timeText = display.showTime ? formatClockTime(now, display) : null;
  const dateText = display.showDate ? formatDate(now, display.dateFormat) : null;

  return (
    <div ref={containerRef} className="sticky-clock pointer-events-none sticky top-0 z-10">
      <div aria-hidden="true" className="invisible mx-auto max-w-[900px] px-5 pt-10 select-none">
        <div className="grid gap-2 p-5 text-center">
          {timeText && (
            <div className="text-[clamp(2.4rem,8vw,5.2rem)] leading-none font-bold tabular-nums">
              {timeText}
            </div>
          )}
          {dateText && (
            <div className="text-[clamp(1rem,2.5vw,1.5rem)] text-muted-foreground">{dateText}</div>
          )}
        </div>
      </div>

      <header
        className="pointer-events-auto absolute inset-x-0 top-0"
        aria-label="Current date and time"
      >
        <div
          aria-hidden="true"
          className="sticky-clock-backdrop pointer-events-none absolute inset-x-0 top-0 -bottom-4 bg-background/85 backdrop-blur-md"
        />
        <div className="sticky-clock-bar relative mx-auto grid min-h-[4.75rem] max-w-[900px] content-center text-center">
          {timeText && (
            <div className="sticky-clock-time leading-none font-bold tabular-nums">{timeText}</div>
          )}
          {dateText && <div className="sticky-clock-date text-muted-foreground">{dateText}</div>}
        </div>
      </header>
    </div>
  );
}
