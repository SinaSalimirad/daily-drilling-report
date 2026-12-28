"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ArrowLeft, FilePlus2, Files } from "lucide-react";
import { useState } from "react";
import { useReport, useReportDate } from "@/components/report-date";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "@/components/ui/toast";
import { useActiveWell } from "@/hooks/use-active-well";
import { api } from "@/lib/api";

export function Reports() {
  const { well } = useActiveWell();
  const [date, setDate] = useReportDate();
  const { report, open } = useReport();
  const [visible, show] = useState(false);
  const client = useQueryClient();
  const well_id = well?.id ?? "";
  const day = date ? format(date, "yyyy-MM-dd") : "";
  const queryKey = ["reports", well_id];
  const list = useQuery({
    queryKey,
    enabled: !!well && visible,
    queryFn: async ({ signal }) => {
      const { data, error } = await api.snapshots.get({
        query: { well_id },
        fetch: { signal },
      });
      if (error) throw Error("Could not load reports");
      return data;
    },
  });
  const reports = list.data ?? [];
  const existing = reports.find((r) => r.date === day);
  const generate = useMutation({
    mutationFn: async (well_id: string) => {
      const dirty =
        client.getQueryData(["wellbore-draft", well_id, "current"]) ||
        client
          .getQueriesData({
            queryKey: ["equipment-draft", `${well_id}.current`],
          })
          .some(([, draft]) => !!draft);
      if (dirty)
        throw Error(
          "Save or discard your well changes before generating a report.",
        );
      const report_no =
        reports.reduce((n, r) => Math.max(n, r.report_no), 0) + 1;
      const { data, error, status } = await api.snapshots.post({
        well_id,
        date: day,
        report_no,
      });
      if (error)
        throw Error(
          status === 409
            ? "Report date or number already used. Check the report list."
            : "Could not generate report.",
        );
      return data;
    },
    onSuccess: (created) => {
      toast.add({
        type: "success",
        title: `Report #${created.report_no} saved for ${created.date}`,
      });
    },
    onError: (e) => toast.add({ type: "error", title: e.message }),
    onSettled: (_, __, id: string) =>
      client.invalidateQueries({ queryKey: ["reports", id] }),
  });
  if (!well || !day) return null;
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
              open(null);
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
                  setDate(parseISO(r.date));
                  open(r);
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
