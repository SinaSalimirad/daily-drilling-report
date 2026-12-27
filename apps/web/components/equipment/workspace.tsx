"use client";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import Link from "next/link";
import type { ComponentType } from "react";
import { assemblyKey, fetchAssembly } from "@/app/assembly/_lib/assembly-api";
import { useReportDate } from "@/components/report-date";
import { Button } from "@/components/ui/button";
import { useActiveWell } from "@/hooks/use-active-well";
import type { Scope } from "@/types/equipment.type";
export function Workspace({
  assembly = false,
  Editor,
}: {
  assembly?: boolean;
  Editor: ComponentType<Scope>;
}) {
  const { well, isError, isPending, data, refetch } = useActiveWell();
  const [date] = useReportDate();
  const scope = {
    well_id: well?.id ?? "",
    date: date ? format(date, "yyyy-MM-dd") : "",
  };
  const storage = `dmr.equipment.v1.${scope.well_id}.${scope.date}`;
  const remote = useQuery({
    queryKey: assemblyKey(scope),
    enabled: !!well && !!date,
    retry: 1,
    queryFn: ({ signal }) => fetchAssembly(scope, signal),
  });
  return (
    <section className="min-w-0 flex-1 space-y-5 bg-zinc-50 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {assembly ? "Bottom hole assembly" : "Drill string"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {assembly
              ? "Arrange tools from surface to bit. Use detailed geometry to define individual components."
              : "Operating depths and submerged intervals from the saved assembly."}
          </p>
        </div>
        {well && (
          <strong className="truncate rounded-md border bg-background px-3 py-1.5 text-sm text-emerald-900">
            {well.name}
          </strong>
        )}
      </header>
      {well && date && remote.data ? (
        <Editor
          key={storage}
          wellId={well.id}
          storage={storage}
          grid={remote.data}
        />
      ) : (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border bg-background text-sm text-muted-foreground">
          {isError || remote.isError ? (
            <>
              <p role="alert">
                {isError ? "Could not load wells." : "Could not load assembly."}
              </p>
              <Button
                variant="outline"
                onClick={() => void (isError ? refetch() : remote.refetch())}
              >
                Retry
              </Button>
            </>
          ) : isPending || !date ? (
            "Loading wells…"
          ) : well ? (
            "Loading assembly…"
          ) : data?.length ? (
            "Select a well in the header to begin."
          ) : (
            <>
              Create a well to begin.
              <Button nativeButton={false} render={<Link href="/wells" />}>
                Manage wells
              </Button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
