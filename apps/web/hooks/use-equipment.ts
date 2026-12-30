"use client";
import { operatingSchema } from "@daily-drilling-report/validations";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useEffect, useRef, useState } from "react";
import {
  assemblyKey,
  assemblyPayload,
  fromGrid,
  SaveConflict,
  saveAssembly,
} from "@/app/assembly/_lib/assembly-api";
import { history } from "@/app/wellbore/_lib/grid";
import { useReportDate, useSnapshot } from "@/components/report-date";
import { toast } from "@/components/ui/toast";
import { blank } from "@/lib/equipment";
import type { Equipment, Scope } from "@/types/equipment.type";

export function useEquipment({ storage, grid }: Scope) {
  "use no memo";
  const client = useQueryClient();
  const draftKey = ["equipment-draft", storage];
  const snapshot = useSnapshot();
  const [date] = useReportDate();
  const day = date ? format(date, "yyyy-MM-dd") : "";
  const { data: legacy } = useQuery({
    queryKey: ["legacy-equipment", grid.well_id, day, grid.revision],
    enabled:
      !snapshot.id &&
      !!day &&
      (grid.revision === null || grid.operating === null),
    queryFn: () => {
      try {
        const raw = localStorage.getItem(
          `dmr.equipment.v1.${grid.well_id}.${day}`,
        );
        if (!raw) return null;
        const old = JSON.parse(raw);
        const operating = operatingSchema.parse(
          old.operating ?? { ...blank.operating, od: "", bore: "" },
        );
        // A previous Assembly-only save may already contain the user's fixed tools.
        const assembly =
          grid.revision === null
            ? (old.assembly ?? [])
            : fromGrid(grid).assembly;
        if (grid.revision !== null && !old.operating) return null;
        const draft = assemblyPayload({
          well_id: grid.well_id,
          revision: null,
          equipment: { assembly, operating },
        });
        return fromGrid({ ...draft, operating });
      } catch {
        return null;
      }
    },
  });
  const saved = fromGrid(grid);
  type Draft = { value: Equipment; baseline: string };
  const [draft, setDraft] = useState<Draft | null>(
    () => client.getQueryData<Draft | null>(draftKey) ?? null,
  );
  function updateDraft(next: Draft | null) {
    setDraft(next);
    client.setQueryData(draftKey, next);
  }
  const value = draft?.value ?? saved;
  const [stack] = useState(() => history<Equipment>());
  const cell = useRef("");
  const baseline = JSON.stringify(saved);
  const dirty = JSON.stringify(value) !== baseline;
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function update(next: Equipment) {
    updateDraft(
      JSON.stringify(next) === JSON.stringify(saved)
        ? null
        : { value: next, baseline: draft?.baseline ?? baseline },
    );
  }
  function commit(next: Equipment, field = "") {
    if (!field || cell.current !== field) stack.record(value);
    cell.current = field;
    update(next);
  }
  function endEdit() {
    cell.current = "";
  }
  function reset() {
    stack.clear();
    endEdit();
    updateDraft(null);
  }
  const mutation = useMutation({
    mutationFn: saveAssembly,
    onSuccess: async (result) => {
      if (snapshot.id) await snapshot.update({ assembly: result });
      else {
        const queryKey = assemblyKey(result);
        await client.cancelQueries({ queryKey });
        client.setQueryData(queryKey, result);
      }
      void client.invalidateQueries({
        queryKey: ["well-results", grid.well_id],
      });
      reset();
      toast.add({
        type: "success",
        title: "Assembly saved",
      });
    },
    onError: (error) => {
      if (error instanceof SaveConflict)
        void client.invalidateQueries({
          queryKey: snapshot.id ? snapshot.queryKey : assemblyKey(grid),
        });
      toast.add({ type: "error", title: error.message });
    },
  });
  function save() {
    if (!dirty || mutation.isPending) return;

    if (draft && draft.baseline !== baseline) {
      toast.add({
        type: "error",
        title: "These inputs changed. Discard your draft to reload.",
      });
      return;
    }

    mutation.mutate({
      well_id: grid.well_id,
      snapshotId: snapshot.id,
      revision: grid.revision,
      equipment: value,
    });
  }
  const actions = {
    dirty,
    save,
    discard: reset,
    busy: mutation.isPending,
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
    importLegacy:
      !snapshot.id &&
      !dirty &&
      legacy &&
      (grid.revision === null || grid.operating === null) &&
      JSON.stringify(legacy) !== JSON.stringify(saved)
        ? () => commit(legacy)
        : null,
  };
}
