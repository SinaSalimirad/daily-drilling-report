"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { useReport, useReportDate } from "@/components/report-date";
import { toast } from "@/components/ui/toast";
import { useActiveWell } from "@/hooks/use-active-well";
import { api } from "@/lib/api";
export function useDailyReports(enabled = true) {
  const { well } = useActiveWell();
  const [date, setDate] = useReportDate();
  const { report, open } = useReport();

  const client = useQueryClient();
  const well_id = well?.id ?? "";
  const day = date ? format(date, "yyyy-MM-dd") : "";
  const queryKey = ["reports", well_id];
  const list = useQuery({
    queryKey,
    enabled: !!well && enabled,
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
        client
          .getQueriesData<{ dirty: boolean }>({
            queryKey: ["record-draft", well_id, "current"],
          })
          .some(([, draft]) => draft?.dirty) ||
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
      Promise.all([
        client.invalidateQueries({ queryKey: ["reports", id] }),
        client.invalidateQueries({ queryKey: ["inventory", id] }),
      ]),
  });

  function select(next: (typeof reports)[number] | null) {
    if (next) setDate(parseISO(next.date));
    open(next);
  }
  return { well_id, report, select, day, reports, existing, list, generate };
}
