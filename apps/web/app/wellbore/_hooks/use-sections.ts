import {
  type WellboreGrid,
  type WellboreRecord,
  wellboreResponseSchema,
} from "@daily-drilling-report/validations";
import { useForm, useStore } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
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
  const draftKey = useMemo(() => ["wellbore-draft", wellId], [wellId]);
  const defaultValues = useMemo(
    () =>
      client.getQueryData<Draft>(draftKey) ?? {
        baseline: initial,
        rows: initial.map(toRow),
      },
    [client, draftKey, initial],
  );
  const form = useForm({
    defaultValues,
    validators: {
      onSubmit: ({ value }) => {
        const { errors } = prepare(wellId, value.baseline, value.rows);
        return errors.size
          ? "Correct the invalid sections before saving."
          : undefined;
      },
    },
    onSubmit: async ({ value }) => {
      const { payload } = prepare(wellId, value.baseline, value.rows);
      await save.mutateAsync(payload);
    },
  });
  const { baseline, rows } = useStore(form.store, (state) => state.values);
  const submitting = useStore(form.store, (state) => state.isSubmitting);
  const [stack] = useState(() => history<Section[]>());
  const editing = useRef("");
  const { errors } = useMemo(
    () => prepare(wellId, baseline, rows),
    [wellId, baseline, rows],
  );
  const dirty = JSON.stringify(rows) !== JSON.stringify(baseline.map(toRow));
  function commit(next: Section[], cell = "", record = true) {
    if (record && (!cell || editing.current !== cell)) stack.record(rows);
    editing.current = cell;
    form.setFieldValue("rows", next);
    client.setQueryData(draftKey, form.state.values);
  }
  function reset(records: WellboreRecord[]) {
    stack.clear();
    editing.current = "";
    form.reset(
      { baseline: records, rows: records.map(toRow) },
      { keepDefaultValues: true },
    );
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
    mutationFn: async (payload: WellboreGrid) => {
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
      reset(saved);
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
      reset(initial);
      void client.invalidateQueries({ queryKey: key(wellId) });
    },
    busy: submitting || save.isPending,
    save: () => {
      if (dirty && !form.state.isSubmitting)
        void form.handleSubmit().catch(() => {
          // The mutation reports server errors through the toast.
        });
    },
  };
}
