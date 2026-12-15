import { ExternalLinkIcon, SettingsIcon, XIcon } from "lucide-react";
import { useId, type ReactNode } from "react";

import { IconTooltip } from "@/components/icon-tooltip";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger
} from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import {
  formatDate,
  type DateFormat,
  type DisplaySettings,
  type TimeFormat
} from "@/lib/display";
import type { Calendar } from "@/lib/events";
import { SYNC_RANGE_DAY_OPTIONS, type Theme } from "@/lib/storage";
import { cn } from "@/lib/utils";

const GITHUB_URL = "https://github.com/cteerakit/new-tab-calendar";

const syncRangeItems = SYNC_RANGE_DAY_OPTIONS.map((days) => ({
  value: days,
  label: `${days} days`
}));

const themeItems: { value: Theme; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" }
];

const timeFormatItems: { value: TimeFormat; label: string }[] = [
  { value: "12h", label: "12-hour" },
  { value: "24h", label: "24-hour" }
];

/** Today's date where that shows the format, or the pattern where a date could be ambiguous. */
const dateFormatItems: { value: DateFormat; label: string }[] = [
  { value: "full", label: formatDate(new Date(), "full") },
  { value: "long", label: formatDate(new Date(), "long") },
  { value: "short", label: formatDate(new Date(), "short") },
  { value: "mdy", label: "MM/DD/YYYY" },
  { value: "dmy", label: "DD/MM/YYYY" },
  { value: "ymd", label: "YYYY-MM-DD" }
];

function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="px-5 py-4">
      <h3 id={titleId} className="mb-1 font-semibold">
        {title}
      </h3>
      {children}
    </section>
  );
}

/** Wraps the control below the label when the drawer is too narrow for both. */
const rowClassName = "flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1";

function SegmentedRow<Value extends string | number>({
  label,
  hint,
  items,
  value,
  onChange
}: {
  label: string;
  hint?: string;
  items: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
}) {
  const id = useId();
  return (
    <div className={rowClassName}>
      <div>
        <div id={id}>{label}</div>
        {hint && (
          <div id={`${id}-hint`} className="text-xs text-muted-foreground">
            {hint}
          </div>
        )}
      </div>
      <SegmentedControl
        aria-labelledby={id}
        aria-describedby={hint && `${id}-hint`}
        items={items}
        value={value}
        onValueChange={onChange}
      />
    </div>
  );
}

function SwitchRow({
  label,
  checked,
  onChange
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Label className={cn(rowClassName, "cursor-pointer font-normal")}>
      {label}
      <Switch checked={checked} onCheckedChange={onChange} />
    </Label>
  );
}

/** The settings button and the drawer it opens. */
export function SettingsDrawer({
  theme,
  display,
  isSignedIn,
  calendars,
  selectedIds,
  syncRangeDays,
  onThemeChange,
  onDisplayChange,
  onToggleCalendar,
  onSyncRangeChange,
  onFeedback,
  feedbackDialog
}: {
  theme: Theme;
  display: DisplaySettings;
  /** Calendar settings are hidden when signed out. */
  isSignedIn: boolean;
  /** Empty until the calendar list has loaded. */
  calendars: Calendar[];
  selectedIds: string[];
  syncRangeDays: number;
  onThemeChange: (theme: Theme) => void;
  onDisplayChange: (changes: Partial<DisplaySettings>) => void;
  onToggleCalendar: (id: string, isSelected: boolean) => void;
  onSyncRangeChange: (days: number) => void;
  onFeedback: () => void;
  feedbackDialog: ReactNode;
}) {
  return (
    <Drawer swipeDirection="right">
      <IconTooltip label="Settings" side="top">
        <DrawerTrigger
          render={<Button variant="outline" size="icon-lg" aria-label="Settings" />}
        >
          <SettingsIcon />
        </DrawerTrigger>
      </IconTooltip>
      {/* Floats off the screen edges, so the right side needs its own border and corners, and no
          bleed filling the gap. */}
      <DrawerContent className="shadow-xl [--drawer-bleed-background:transparent] [--drawer-inset:1rem] data-[swipe-direction=right]:rounded-r-xl data-[swipe-direction=right]:border-r">
        <DrawerHeader className="flex-row items-center justify-between border-b py-3 pr-3 pb-3 pl-5">
          <DrawerTitle className="text-lg font-semibold">Settings</DrawerTitle>
          <DrawerClose render={<Button variant="ghost" size="icon" aria-label="Close settings" />}>
            <XIcon />
          </DrawerClose>
        </DrawerHeader>

        <ScrollArea className="min-h-0 flex-1">
          <div className="divide-y">
            <SettingsSection title="Appearance">
              <SegmentedRow
                label="Theme"
                items={themeItems}
                value={theme}
                onChange={onThemeChange}
              />
            </SettingsSection>

            {/* Options that depend on another setting sit below it and show only when they apply. */}
            <SettingsSection title="Time and date">
              <SwitchRow
                label="Show time"
                checked={display.showTime}
                onChange={(showTime) => onDisplayChange({ showTime })}
              />
              {/* Stays when the clock is hidden, because event times use it too. */}
              <SegmentedRow
                label="Time format"
                hint="Also used for events"
                items={timeFormatItems}
                value={display.timeFormat}
                onChange={(timeFormat) => onDisplayChange({ timeFormat })}
              />
              {display.showTime && display.timeFormat === "12h" && (
                <SwitchRow
                  label="Show AM/PM"
                  checked={display.showAmPm}
                  onChange={(showAmPm) => onDisplayChange({ showAmPm })}
                />
              )}
              <SwitchRow
                label="Show date"
                checked={display.showDate}
                onChange={(showDate) => onDisplayChange({ showDate })}
              />
              {display.showDate && (
                <div className={rowClassName}>
                  <Label htmlFor="date-format" className="font-normal">
                    Date format
                  </Label>
                  <Select
                    items={dateFormatItems}
                    value={display.dateFormat}
                    onValueChange={(dateFormat) => dateFormat && onDisplayChange({ dateFormat })}
                  >
                    <SelectTrigger id="date-format" className="max-w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {dateFormatItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </SettingsSection>

            {isSignedIn && (
              <SettingsSection title="Calendars">
                {calendars.length > 0 ? (
                  <>
                    <SegmentedRow
                      label="Show events for"
                      items={syncRangeItems}
                      value={syncRangeDays}
                      onChange={onSyncRangeChange}
                    />
                    <div role="group" aria-label="Calendars to show" className="mt-1">
                      {calendars.map((calendar) => (
                        <Label
                          key={calendar.id}
                          className="-mx-2 min-h-10 cursor-pointer gap-3 rounded-lg px-2 py-1.5 leading-snug font-normal hover:bg-muted/60"
                        >
                          <span
                            className="size-2.5 shrink-0 rounded-full border"
                            style={{ backgroundColor: calendar.backgroundColor || "transparent" }}
                            aria-hidden="true"
                          />
                          <span className="min-w-0 flex-1 wrap-anywhere">{calendar.summary}</span>
                          <Checkbox
                            checked={selectedIds.includes(calendar.id)}
                            onCheckedChange={(isSelected) =>
                              onToggleCalendar(calendar.id, isSelected)
                            }
                          />
                        </Label>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-muted-foreground">
                    Your calendars haven’t loaded yet. If this doesn’t change, close settings and
                    refresh.
                  </p>
                )}
              </SettingsSection>
            )}
            <div className="flex flex-wrap gap-2 px-5 py-4">
              <Button
                variant="outline"
                aria-haspopup="dialog"
                onClick={onFeedback}
              >
                Send feedback
              </Button>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
              >
                View on GitHub
                <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </ScrollArea>
        {feedbackDialog}
      </DrawerContent>
    </Drawer>
  );
}
