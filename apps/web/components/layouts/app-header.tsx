"use client";

import { addDays, format } from "date-fns";
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Cog,
  Settings,
  Settings2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useReport, useReportDate } from "@/components/report-date";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ReportRibbon } from "./report-ribbon";
import { Reports } from "./reports";
import { WellSelector } from "./well-selector";

export function AppHeader() {
  const { report } = useReport();
  const [date, setDate] = useReportDate();
  const [calendarOpen, setCalendarOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 w-full border-b border-zinc-200 bg-[#1b6348]">
      <div className="text-white">
        <div className="flex min-h-11 w-full flex-wrap items-center justify-end gap-1 px-2 py-1 sm:gap-3 sm:px-4 [&_button:not([data-slot=select-trigger]):hover]:bg-white/15 [&_button:not([data-slot=select-trigger]):hover]:text-white [&_button:not([data-slot=select-trigger])[aria-expanded=true]]:bg-white/15 [&_button:not([data-slot=select-trigger])[aria-expanded=true]]:text-white">
          <Link
            href="/"
            className="mr-auto flex items-center gap-2 text-sm font-semibold tracking-tight md:text-base"
          >
            Daily Drilling Report
          </Link>
          <div className="flex flex-wrap min-w-0 items-center gap-1 max-md:order-last max-md:w-full max-md:justify-end sm:gap-2">
            <WellSelector />
            <Reports />
            {report ? (
              <time
                className="px-2 text-sm tabular-nums"
                dateTime={report.date}
              >
                {report.date}
              </time>
            ) : (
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

                <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                  <PopoverTrigger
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
                  </PopoverTrigger>
                  <PopoverContent
                    sideOffset={8}
                    align="end"
                    className="w-auto p-1"
                  >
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
                  </PopoverContent>
                </Popover>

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
            )}
          </div>
          <div className="flex items-center gap-1">
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Notifications"
                  />
                }
              >
                <Bell aria-hidden="true" />
              </PopoverTrigger>
              <PopoverContent sideOffset={8} align="end" className="w-64 p-4">
                <PopoverTitle>Notifications</PopoverTitle>
                <PopoverDescription>No new notifications.</PopoverDescription>
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger
                render={
                  <Button variant="ghost" size="icon" aria-label="Settings" />
                }
              >
                <Settings aria-hidden="true" />
              </PopoverTrigger>
              <PopoverContent sideOffset={8} align="end" className="w-52 p-3">
                <PopoverTitle>Settings</PopoverTitle>
                <PopoverDescription>
                  No settings available yet.
                </PopoverDescription>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>
      <ReportRibbon />
    </header>
  );
}
