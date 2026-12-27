"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Redo2, Save, Undo2 } from "lucide-react";
import Link from "next/link";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { useReportDate } from "@/components/report-date";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useActiveWell } from "@/hooks/use-active-well";
import { history } from "../wellbore/_lib/grid";
import { blank, type Equipment } from "./model";

export type Scope = { wellId: string; storage: string };
export function Workspace({
  assembly = false,
  Editor,
}: {
  assembly?: boolean;
  Editor: ComponentType<Scope>;
}) {
  const { well, isError, isPending, data, refetch } = useActiveWell();
  const [date] = useReportDate();
  const storage =
    well && date
      ? `dmr.equipment.v1.${well.id}.${format(date, "yyyy-MM-dd")}`
      : "";
  return (
    <section className="min-w-0 flex-1 space-y-5 bg-zinc-50 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {assembly ? "Bottom hole assembly" : "Drill string"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {assembly
              ? "Arrange tools from surface to bit. Use detailed geometry for multi-part tools."
              : "Operating depths and submerged intervals from the saved assembly."}
          </p>
        </div>
        {well && (
          <strong className="truncate rounded-md border bg-background px-3 py-1.5 text-sm text-emerald-900">
            {well.name}
          </strong>
        )}
      </header>
      {well && storage ? (
        <Editor key={storage} wellId={well.id} storage={storage} />
      ) : (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border bg-background text-sm text-muted-foreground">
          {isError ? (
            <>
              <p role="alert">Could not load wells.</p>
              <Button variant="outline" onClick={() => void refetch()}>
                Retry
              </Button>
            </>
          ) : isPending || !date ? (
            "Loading wells…"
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

function load(storage: string): Equipment {
  const raw = localStorage.getItem(storage);
  return raw ? JSON.parse(raw) : blank;
}
export function useEquipment<K extends keyof Equipment>(
  storage: string,
  key: K,
) {
  "use no memo";
  const client = useQueryClient();
  const draftKey = ["equipment-draft", storage, key];
  const savedKey = ["equipment", storage];
  const { data: saved } = useQuery({
    queryKey: savedKey,
    queryFn: () => load(storage),
    staleTime: Infinity,
    initialData: () => {
      try {
        return load(storage);
      } catch {
        return blank;
      }
    },
  });
  const [value, setValue] = useState(
    () => client.getQueryData<Equipment[K]>(draftKey) ?? saved[key],
  );
  const [stack] = useState(() => history<Equipment[K]>());
  const cell = useRef("");
  const dirty = JSON.stringify(value) !== JSON.stringify(saved[key]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function update(next: Equipment[K]) {
    setValue(next);
    client.setQueryData(draftKey, next);
  }
  function commit(next: Equipment[K], field = "") {
    if (!field || cell.current !== field) stack.record(value);
    cell.current = field;
    update(next);
  }
  function endEdit() {
    cell.current = "";
  }
  function reset(next: Equipment) {
    stack.clear();
    endEdit();
    client.setQueryData(savedKey, next);
    setValue(next[key]);
    client.removeQueries({ queryKey: draftKey });
  }
  function save() {
    try {
      const next = { ...load(storage), [key]: value };
      localStorage.setItem(storage, JSON.stringify(next));
      reset(next);
      toast.add({ type: "success", title: "Saved in this browser" });
    } catch {
      toast.add({
        type: "error",
        title: "Could not save. Check browser storage.",
      });
    }
  }
  const actions = {
    dirty,
    save,
    discard: () => reset(saved),
    canUndo: stack.canUndo,
    canRedo: stack.canRedo,
    undo: () => {
      endEdit();
      update(stack.undo(value));
    },
    redo: () => {
      endEdit();
      update(stack.redo(value));
    },
  };
  return {
    value,
    commit,
    endEdit,
    actions,
    equipment: { ...saved, [key]: value },
  };
}
export function EditFooter({
  actions: a,
  invalid,
}: {
  actions: ReturnType<typeof useEquipment>["actions"];
  invalid: boolean;
}) {
  if (!a.dirty && !a.canUndo && !a.canRedo) return null;
  return (
    <footer className="flex flex-wrap items-center justify-end gap-1 border-t px-4 py-2">
      {a.dirty && (
        <span className="mr-auto text-xs text-amber-700">Unsaved changes</span>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Undo"
        disabled={!a.canUndo}
        onClick={a.undo}
      >
        <Undo2 />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Redo"
        disabled={!a.canRedo}
        onClick={a.redo}
      >
        <Redo2 />
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={!a.dirty && !a.canRedo}
        onClick={a.discard}
      >
        Discard
      </Button>
      <Button
        size="sm"
        className="bg-[#1b6348] hover:bg-emerald-900"
        disabled={!a.dirty || invalid}
        onClick={a.save}
      >
        <Save />
        Save
      </Button>
    </footer>
  );
}
