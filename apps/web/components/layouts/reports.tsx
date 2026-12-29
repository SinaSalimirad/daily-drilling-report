"use client";
import { ArrowLeft, FilePlus2, Files } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";

import { useDailyReports } from "@/hooks/use-daily-reports";
export function Reports() {
  const [visible, show] = useState(false);
  const { well_id, report, select, day, reports, existing, list, generate } =
    useDailyReports(visible);
  if (!well_id || !day) return null;
  return (
    <Popover open={visible} onOpenChange={show}>
      <PopoverTrigger
        render={
          <Button
            size="sm"
            variant="ghost"
            className={report ? "bg-amber-100 text-amber-950" : "bg-white/10"}
          />
        }
      >
        <Files />{" "}
        {report ? `Report #${report.report_no}` : "Current well · Reports"}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-3">
        <PopoverTitle>Daily reports</PopoverTitle>
        {report ? (
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              select(null);
              show(false);
            }}
          >
            <ArrowLeft />
            Return to current well
          </Button>
        ) : (
          <>
            <PopoverDescription>
              Generate an independent copy of saved well data for {day}.
            </PopoverDescription>
            {!existing && (
              <Button
                className="w-full bg-[#1b6348]"
                disabled={
                  !list.isSuccess || list.isFetching || generate.isPending
                }
                onClick={() => generate.mutate(well_id)}
              >
                <FilePlus2 />
                {generate.isPending ? "Generating…" : "Generate report"}
              </Button>
            )}
            {existing && (
              <p className="text-sm">A report already exists for this date.</p>
            )}
          </>
        )}
        <div className="max-h-64 overflow-auto border-t pt-2">
          {list.isError ? (
            <Button variant="outline" onClick={() => void list.refetch()}>
              Retry loading reports
            </Button>
          ) : list.isPending ? (
            "Loading…"
          ) : !reports.length ? (
            <p className="text-sm text-muted-foreground">No reports yet</p>
          ) : (
            reports.map((r) => (
              <Button
                key={r.id}
                variant={report?.id === r.id ? "secondary" : "ghost"}
                disabled={!r.available}
                className="w-full justify-between tabular-nums"
                onClick={() => {
                  select(r);
                  show(false);
                }}
              >
                <span>
                  #{r.report_no} {!r.available && "· Legacy"}
                </span>
                <span>{r.date}</span>
              </Button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
