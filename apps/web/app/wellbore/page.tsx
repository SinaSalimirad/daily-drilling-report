"use client";
import Link from "next/link";
import { useSnapshot } from "@/components/report-date";
import { Button } from "@/components/ui/button";
import { useActiveWell } from "@/hooks/use-active-well";
import { Sections } from "./_components/sections";
import { useSections } from "./_hooks/use-sections";

export default function WellborePage() {
  const { well, data: wells, isPending, isError, refetch } = useActiveWell();
  const snapshot = useSnapshot();
  const query = useSections(well?.id ?? "");
  return (
    <section className="min-w-0 flex-1 space-y-5 bg-zinc-50 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Wellbore geometry
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Actual and planned sections · Measured depth from surface
          </p>
        </div>
        {well && (
          <strong className="max-w-full truncate rounded-md border bg-background px-3 py-1.5 text-sm text-emerald-900">
            {snapshot.id ? snapshot.query.data?.well.name : well.name}
          </strong>
        )}
      </header>
      {well && query.data ? (
        <Sections
          key={snapshot.id ?? well.id}
          wellId={well.id}
          initial={query.data}
        />
      ) : (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border bg-background text-sm text-muted-foreground">
          {isError || query.isError ? (
            <>
              <p role="alert">Could not load wellbore data.</p>
              <Button
                variant="outline"
                onClick={() => void (isError ? refetch() : query.refetch())}
              >
                Retry
              </Button>
            </>
          ) : isPending || well ? (
            "Loading sections…"
          ) : wells?.length ? (
            "Select a well in the header to edit its sections."
          ) : (
            <>
              <p>Create a well to start defining its sections.</p>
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
