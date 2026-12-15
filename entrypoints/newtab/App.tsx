import { ExternalLinkIcon, RefreshCwIcon } from "lucide-react";

import { StickyClock } from "@/components/clock";
import { EventList } from "@/components/event-list";
import { useFeedbackWidget } from "@/components/feedback-widget";
import { FreeDayBanner } from "@/components/free-day-banner";
import { IconTooltip } from "@/components/icon-tooltip";
import { SettingsDrawer } from "@/components/settings-drawer";
import { SignedOutView } from "@/components/signed-out-view";
import { Button, buttonVariants } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useCalendarEvents } from "@/hooks/use-calendar-events";
import { useDisplaySettings } from "@/hooks/use-display-settings";
import { useTheme } from "@/hooks/use-theme";
import { partitionEventsTodayAndUpcoming } from "@/lib/events";
import { cn } from "@/lib/utils";

const GOOGLE_CALENDAR_URL = "https://calendar.google.com";

export function App() {
  const calendar = useCalendarEvents();
  const { theme, changeTheme } = useTheme();
  const { display, changeDisplay } = useDisplaySettings();
  const feedback = useFeedbackWidget(calendar.feedbackUser, theme);

  const { today, upcoming } = partitionEventsTodayAndUpcoming(calendar.events);
  // A calendar that failed to load could still have events today.
  const isFreeToday = calendar.hasLoadedEvents && !calendar.warning && !today.length;
  const hasClock = display.showTime || display.showDate;

  return (
    <TooltipProvider delay={450}>
      <div
        className="fixed right-5 bottom-5 z-20 flex items-center gap-2"
        role="group"
        aria-label="Page actions"
      >
        {calendar.isSignedIn && (
          <IconTooltip label="Refresh" side="top">
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="Refresh events"
              aria-busy={calendar.isLoading}
              disabled={calendar.isLoading}
              onClick={() => void calendar.refresh()}
            >
              <RefreshCwIcon className={calendar.isLoading ? "animate-spin" : undefined} />
            </Button>
          </IconTooltip>
        )}
        <SettingsDrawer
          theme={theme}
          display={display}
          isSignedIn={calendar.isSignedIn}
          calendars={calendar.calendars}
          selectedIds={calendar.selectedIds}
          syncRangeDays={calendar.syncRangeDays}
          onThemeChange={changeTheme}
          onDisplayChange={changeDisplay}
          onToggleCalendar={(id, isSelected) => void calendar.toggleCalendar(id, isSelected)}
          onSyncRangeChange={(days) => void calendar.setSyncRangeDays(days)}
          onFeedback={feedback.openFeedback}
          feedbackDialog={feedback.widget}
        />
      </div>

      {calendar.isSignedIn ? (
        <>
          <StickyClock display={display} />

          <main
            className={cn(
              "mx-auto flex max-w-[900px] flex-col gap-5 px-5 pb-20",
              hasClock ? "pt-5" : "pt-10"
            )}
          >
            <section className="flex flex-col gap-3 p-5" aria-label="Calendar events">
            <div className="flex items-center gap-1">
              <h1 className="text-xl font-semibold">Events</h1>
              <IconTooltip label="Open Google Calendar" side="top">
                <a
                  href={GOOGLE_CALENDAR_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open Google Calendar"
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "icon-sm" }),
                    "text-muted-foreground"
                  )}
                >
                  <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
                </a>
              </IconTooltip>
            </div>

            {isFreeToday && <FreeDayBanner />}

            <div role="status" className="text-sm text-muted-foreground empty:hidden">
              {calendar.status && <p>{calendar.status}</p>}
              {calendar.warning && <p className="text-destructive">{calendar.warning}</p>}
            </div>

            {calendar.events.length > 0 && (
              <div className="flex flex-col gap-5">
                {!isFreeToday && (
                  <EventList
                    title="Today"
                    events={today}
                    timeFormat={display.timeFormat}
                    emptyText="No events today."
                  />
                )}
                <EventList
                  title="Upcoming"
                  events={upcoming}
                  timeFormat={display.timeFormat}
                  emptyText="No upcoming events."
                />
              </div>
            )}
            </section>
          </main>
        </>
      ) : (
        <SignedOutView
          display={display}
          isCheckingSession={calendar.isCheckingSession}
          isSigningIn={calendar.isSigningIn}
          status={calendar.status}
          onSignIn={() => void calendar.signIn()}
        />
      )}
    </TooltipProvider>
  );
}
