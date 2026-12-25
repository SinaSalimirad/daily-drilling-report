"use client";

import { Popover } from "@base-ui/react/popover";
import { addDays, format } from "date-fns";
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Settings2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";

export function AppHeader() {
  const [date, setDate] = useState<Date | undefined>();
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    setDate(new Date());
  }, []);

  return (
    <header className="sticky top-0 z-30 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="mx-auto flex min-h-16 w-full max-w-screen-2xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <span className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
          Daily Drilling Report
        </span>

        <div className="flex items-center gap-1 sm:gap-2">
          <Popover.Root>
            <Popover.Trigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Notifications"
                />
              }
            >
              <Bell aria-hidden="true" />
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner sideOffset={8} align="end">
                <Popover.Popup className="z-50 w-64 rounded-lg border border-border bg-popover p-4 text-sm text-popover-foreground shadow-lg outline-none">
                  <p className="font-medium">Notifications</p>
                  <p className="mt-2 text-muted-foreground">
                    No new notifications.
                  </p>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>

          <Popover.Root>
            <Popover.Trigger
              render={
                <Button variant="ghost" size="icon" aria-label="Settings" />
              }
            >
              <Settings2 aria-hidden="true" />
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner sideOffset={8} align="end">
                <Popover.Popup className="z-50 w-52 rounded-lg border border-border bg-popover p-3 text-sm text-popover-foreground shadow-lg outline-none">
                  <p className="font-medium">Settings</p>
                  <p className="mt-2 text-muted-foreground">
                    No settings available yet.
                  </p>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>

          <div
            className="mx-1 hidden h-7 w-px bg-border sm:block"
            aria-hidden="true"
          />

          <nav aria-label="Report date" className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous day"
              disabled={!date}
              onClick={() =>
                setDate((current) => current && addDays(current, -1))
              }
            >
              <ChevronLeft aria-hidden="true" />
            </Button>

            <Popover.Root open={calendarOpen} onOpenChange={setCalendarOpen}>
              <Popover.Trigger
                render={
                  <Button
                    variant="outline"
                    className="min-w-36 gap-2 tabular-nums"
                    aria-label="Choose report date"
                  />
                }
              >
                <CalendarDays aria-hidden="true" />
                {date ? (
                  <time dateTime={format(date, "yyyy-MM-dd")}>
                    {format(date, "dd MMM yyyy")}
                  </time>
                ) : (
                  <span>Choose date</span>
                )}
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Positioner sideOffset={8} align="end">
                  <Popover.Popup className="z-50 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={(selected) => {
                        if (selected) {
                          setDate(selected);
                          setCalendarOpen(false);
                        }
                      }}
                    />
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>

            <Button
              variant="ghost"
              size="icon"
              aria-label="Next day"
              disabled={!date}
              onClick={() =>
                setDate((current) => current && addDays(current, 1))
              }
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </nav>
        </div>
      </div>
    </header>
  );
}
