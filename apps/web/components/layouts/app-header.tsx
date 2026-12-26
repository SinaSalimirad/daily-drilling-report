"use client";

import { Popover } from "@base-ui/react/popover";
import { addDays, format } from "date-fns";
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Settings2,
  Sheet,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { ReportRibbon } from "./report-ribbon";
import { WellSelector } from "./well-selector";

export function AppHeader() {
  const [date, setDate] = useState<Date | undefined>();
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    setDate(new Date());
  }, []);

  return (
    <header className="sticky top-0 z-30 w-full border-b border-zinc-200 bg-[#1b6348]">
      <div className="text-white">
        <div className="flex min-h-11 w-full flex-wrap items-center justify-end gap-1 px-2 py-1 sm:gap-3 sm:px-4 [&_button:hover]:bg-white/15 [&_button:hover]:text-white [&_button[aria-expanded=true]]:bg-white/15 [&_button[aria-expanded=true]]:text-white">
          <Link
            href="/"
            className="mr-auto flex items-center gap-2 text-sm font-semibold tracking-tight md:text-base"
          >
            <Sheet className="size-5 text-white" aria-hidden="true" />
            Daily Drilling Report
          </Link>
          <div className="flex min-w-0 items-center gap-1 max-md:order-last max-md:w-full max-md:justify-end sm:gap-2">
            <WellSelector />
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
                      className="gap-2 rounded-[4px] border-white/25 bg-white/10 tabular-nums hover:bg-white/20 hover:text-white aria-expanded:bg-white/20 aria-expanded:text-white"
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
                  <Popover.Positioner
                    sideOffset={8}
                    align="end"
                    className="z-50"
                  >
                    <Popover.Popup className="rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none">
                      <Calendar
                        mode="single"
                        defaultMonth={date}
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
          <div className="flex items-center gap-1">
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
                <Popover.Positioner sideOffset={8} align="end" className="z-50">
                  <Popover.Popup className="w-64 rounded-lg border border-border bg-popover p-4 text-sm text-popover-foreground shadow-lg outline-none">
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
                <Popover.Positioner sideOffset={8} align="end" className="z-50">
                  <Popover.Popup className="w-52 rounded-lg border border-border bg-popover p-3 text-sm text-popover-foreground shadow-lg outline-none">
                    <p className="font-medium">Settings</p>
                    <p className="mt-2 text-muted-foreground">
                      No settings available yet.
                    </p>
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
          </div>
        </div>
      </div>
      <ReportRibbon />
    </header>
  );
}
