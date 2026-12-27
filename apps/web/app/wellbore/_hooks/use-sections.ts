import {
  type WellboreRecord,
  wellboreResponseSchema,
} from "@daily-drilling-report/validations";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/ui/toast";
import { history } from "../_lib/grid";
import { prepare, toRow } from "../_lib/model";
import type { Draft, GridProps, Section } from "../_types/grid";

const key = (id: string) => ["wellbores", id];
export function useSections(wellId: string) {
  return useQuery({
    queryKey: key(wellId),
    enabled: !!wellId,
    retry: 1,
    queryFn: async ({ signal }) => {
      const response = await fetch(`/api/wellbores?well_id=${wellId}`, {
        signal,
      });
      if (!response.ok) throw Error("Could not load sections.");
      return wellboreResponseSchema.array().parse(await response.json());
    },
  });
}
export function useEditor({ wellId, initial }: GridProps) {
  const client = useQueryClient();
  const draftKey = ["wellbore-draft", wellId];
  const [draft, setDraft] = useState(() =>
    client.getQueryData<Draft>(draftKey),
  );
  const baseline = draft?.baseline ?? initial;
  const rows = draft?.rows ?? initial.map(toRow);
  const [stack] = useState(() => history<Section[]>());
  const editing = useRef("");
  const { errors, payload } = prepare(wellId, baseline, rows);
  const dirty =
    !!draft && JSON.stringify(rows) !== JSON.stringify(baseline.map(toRow));
  function commit(next: Section[], cell = "", record = true) {
    if (record && (!cell || editing.current !== cell)) stack.record(rows);
    editing.current = cell;
    const value = { baseline, rows: next };
    client.setQueryData(draftKey, value);
    setDraft(value);
  }
  function reset() {
    stack.clear();
    editing.current = "";
    setDraft(undefined);
    client.removeQueries({ queryKey: draftKey });
  }
  function undo() {
    commit(stack.undo(rows), "", false);
  }
  function redo() {
    commit(stack.redo(rows), "", false);
  }
  const save = useMutation({
    mutationKey: ["save-sections", wellId],
    mutationFn: async () => {
      const response = await fetch("/api/wellbores", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok)
        throw Error(
          response.status === 409
            ? "Another edit was saved. Discard your draft to reload."
            : "Could not save sections. Please retry.",
        );
      return wellboreResponseSchema.array().parse(await response.json());
    },
    onError: (e) => toast.add({ type: "error", title: e.message }),
    onSuccess: async (saved: WellboreRecord[]) => {
      await client.cancelQueries({ queryKey: key(wellId) });
      client.setQueryData(key(wellId), saved);
      reset();
      toast.add({ type: "success", title: "Wellbore sections saved" });
    },
  });
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return {
    rows,
    errors,
    dirty,
    commit,
    undo,
    redo,
    canUndo: stack.canUndo,
    canRedo: stack.canRedo,
    endEdit: () => {
      editing.current = "";
    },
    discard: () => {
      reset();
      void client.invalidateQueries({ queryKey: key(wellId) });
    },
    busy: save.isPending,
    save: () => {
      if (dirty && !errors.size && !save.isPending) save.mutate();
    },
  };
}
