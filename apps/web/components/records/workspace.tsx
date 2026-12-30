"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { card } from "@/components/equipment/geometry";
import { useReport } from "@/components/report-date";
import { Button } from "@/components/ui/button";
import { useActiveWell } from "@/hooks/use-active-well";
import type { Scope } from "@/lib/records";
import { cn } from "@/lib/utils";

export function Workspace({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  children: (scope: Scope) => ReactNode;
}) {
  const wells = useActiveWell();
  const { well } = wells;
  const { report } = useReport();
  const scope = well
    ? { well_id: well.id, ...(report && { snapshot_id: report.id }) }
    : null;
  return (
    <section className="min-w-0 flex-1 space-y-5 bg-zinc-50 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        {well && (report || action) && (
          <div className="flex flex-wrap items-center gap-2">
            {report && (
              <strong className="truncate rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-950">
                Report #{report.report_no} · {report.date}
              </strong>
            )}
            {action}
          </div>
        )}
      </header>
      {scope ? (
        <div
          key={scope.well_id + (scope.snapshot_id ?? "")}
          className="space-y-5"
        >
          {children(scope)}
        </div>
      ) : wells.isPending || wells.isError ? (
        <Loading query={wells} />
      ) : (
        <div
          className={cn(
            card,
            "flex min-h-48 flex-col items-center justify-center gap-3 text-sm text-muted-foreground",
          )}
        >
          {wells.data?.length
            ? "Select a well in the header to begin."
            : "Create a well to begin."}
          <Button nativeButton={false} render={<Link href="/wells" />}>
            Manage wells
          </Button>
        </div>
      )}
    </section>
  );
}

export function Loading({
  query,
}: {
  query: {
    isError: boolean;
    error: Error | null;
    refetch: () => Promise<unknown>;
  };
}) {
  return (
    <div
      className={cn(
        card,
        "flex min-h-48 items-center justify-center gap-3 text-sm text-muted-foreground",
      )}
    >
      {query.isError ? (
        <>
          <p role="alert">{query.error?.message ?? "Could not load data."}</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </>
      ) : (
        "Loading…"
      )}
    </div>
  );
}

export function Summary({ items }: { items: [string, ReactNode, string?][] }) {
  return (
    <dl
      className={cn(card, "grid grid-cols-2 gap-px bg-border sm:grid-cols-4")}
    >
      {items.map(([name, value, unit]) => (
        <div key={name} className="min-w-0 bg-background p-4">
          <dt className="text-xs text-muted-foreground">{name}</dt>
          <dd className="mt-2 truncate text-lg font-semibold tabular-nums">
            {value ?? "—"}{" "}
            <span className="text-xs font-normal text-muted-foreground">
              {unit}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
