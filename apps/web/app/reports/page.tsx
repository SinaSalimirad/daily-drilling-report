"use client";
import { ArrowLeft, Download, FilePlus2, Files } from "lucide-react";
import { card, heading } from "@/components/equipment/geometry";
import { Loading, Workspace } from "@/components/records/workspace";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDailyReports } from "@/hooks/use-daily-reports";
import { useExportReport } from "@/hooks/use-export-report";

function ReportList() {
  const pdf = useExportReport();
  const { well_id, report, select, day, reports, existing, list, generate } =
    useDailyReports();
  if (!list.data) return <Loading query={list} />;
  return (
    <article className={card}>
      <header className={heading}>
        <h2 className="flex items-center gap-2 font-semibold">
          <Files className="size-4 text-emerald-800" />
          Daily reports
        </h2>
        {report ? (
          <Button variant="outline" onClick={() => select(null)}>
            <ArrowLeft />
            Return to current well
          </Button>
        ) : existing ? (
          <Button
            variant="outline"
            disabled={!existing.available}
            onClick={() => select(existing)}
          >
            Open report #{existing.report_no}
          </Button>
        ) : (
          <Button
            className="bg-[#1b6348]"
            disabled={!day || list.isFetching || generate.isPending}
            onClick={() => generate.mutate(well_id)}
          >
            <FilePlus2 />
            {generate.isPending ? "Generating…" : `Generate report · ${day}`}
          </Button>
        )}
      </header>
      <p className="px-4 pb-4 text-sm text-muted-foreground">
        {report
          ? "Edits in other modules apply only to the open report."
          : existing
            ? "A report already exists for the selected date. Choose another date in the header to generate a new report."
            : "Choose a date in the header. Each report is an independent copy of the saved well data."}
      </p>
      <Table className="text-[13px] tabular-nums">
        <TableHeader className="border-y bg-zinc-50 [&_th]:px-4 [&_th]:text-xs">
          <TableRow>
            <TableHead>Report number</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reports.map((r) => (
            <TableRow
              key={r.id}
              className="data-[state=selected]:bg-emerald-50 [&_td]:px-4"
              data-state={r.id === report?.id ? "selected" : undefined}
            >
              <TableCell className="font-medium">#{r.report_no}</TableCell>
              <TableCell>{r.date}</TableCell>
              <TableCell>
                {!r.available
                  ? "Legacy"
                  : r.id === report?.id
                    ? "Open"
                    : "Saved"}
              </TableCell>
              <TableCell className="flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  title="Download the saved report"
                  disabled={!r.available || pdf.isPending}
                  onClick={() => pdf.mutate(r)}
                >
                  <Download />
                  {pdf.isPending && pdf.variables.id === r.id
                    ? "Exporting…"
                    : "Export PDF"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!r.available || r.id === report?.id}
                  onClick={() => select(r)}
                >
                  Open report
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!reports.length && (
        <p className="p-8 text-center text-sm text-muted-foreground">
          No daily reports yet
        </p>
      )}
    </article>
  );
}
export default function Reports() {
  return (
    <Workspace
      title="Reports"
      description="Generate and reopen daily reports for the selected well."
    >
      {() => <ReportList />}
    </Workspace>
  );
}
