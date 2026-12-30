"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api";

type Report = { id: string; well_id: string };

async function getReport({ id, well_id }: Report) {
  const { data, error } = await api.snapshots({ id }).dmr.get({
    query: { well_id },
  });
  if (error || !data) throw Error("Could not load the saved report.");
  return data;
}

export type DailyReport = Awaited<ReturnType<typeof getReport>>;

export function useExportReport() {
  return useMutation({
    mutationFn: async (report: Report) => {
      const [data, { renderReport }] = await Promise.all([
        getReport(report),
        import("@/app/reports/_pdf/report"),
      ]);
      const file = await renderReport(data);
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      const well = data.well.replace(/[\\/:*?"<>|]/g, "-");
      const number = String(data.reportNo).padStart(3, "0");
      link.download = `DMR-${number}, ${well}, ${data.date.replaceAll("-", ".")}.pdf`;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
    onError: () =>
      toast.add({
        type: "error",
        title: "Could not export PDF. Reload the report and try again.",
      }),
  });
}
