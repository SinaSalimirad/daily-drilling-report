"use client";
import { operatingSchema } from "@daily-drilling-report/validations";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useEffect, useRef, useState } from "react";
import {
  assemblyKey,
  assemblyPayload,
  SaveConflict,
  saveAssembly,
  toTools,
} from "@/app/assembly/_lib/assembly-api";
import { history } from "@/app/wellbore/_lib/grid";
import { useReportDate, useSnapshot } from "@/components/report-date";
import { toast } from "@/components/ui/toast";
import { blank } from "@/lib/equipment";
import type { Equipment, Scope } from "@/types/equipment.type";

export function useEquipment<K extends keyof Equipment>(
  { storage, grid }: Scope,
  key: K,
) {
  "use no memo";
  const client = useQueryClient();
  const draftKey = ["equipment-draft", storage, key];
  const snapshot = useSnapshot();
  const [date] = useReportDate();
  const day = date ? format(date, "yyyy-MM-dd") : "";
  const { data: legacy } = useQuery({
    queryKey: ["legacy-equipment", grid.well_id, day, key],
    enabled:
      !snapshot.id &&
      !!day &&
      (key === "assembly" ? grid.revision === null : grid.operating === null),
    queryFn: () => {
      try {
        const raw = localStorage.getItem(
          `dmr.equipment.v1.${grid.well_id}.${day}`,
        );
        if (!raw) return null;
        const old = JSON.parse(raw);
        if (key === "operating") return operatingSchema.parse(old.operating);
        if (!old.assembly?.length) return null;
        return toTools(
          assemblyPayload({
            well_id: grid.well_id,
            revision: null,
            tools: old.assembly,
            operating: null,
          }),
        );
      } catch {
        return null;
      }
    },
  });
  const saved: Equipment = {
    assembly: toTools(grid),
    operating: grid.operating ?? blank.operating,
  };
  type Draft = { value: Equipment[K]; baseline: string };
  const [draft, setDraft] = useState<Draft | null>(
    () => client.getQueryData<Draft | null>(draftKey) ?? null,
  );
  function updateDraft(next: Draft | null) {
    setDraft(next);
    client.setQueryData(draftKey, next);
  }
  const value = draft?.value ?? saved[key];
  const [stack] = useState(() => history<Equipment[K]>());
  const cell = useRef("");
  const baseline = JSON.stringify(saved[key]);
  const dirty = JSON.stringify(value) !== baseline;
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function update(next: Equipment[K]) {
    updateDraft(
      JSON.stringify(next) === JSON.stringify(saved[key])
        ? null
        : { value: next, baseline: draft?.baseline ?? baseline },
    );
  }
  function commit(next: Equipment[K], field = "") {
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
      reset();
      toast.add({
        type: "success",
        title: key === "assembly" ? "Assembly saved" : "Drill string saved",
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
    // A save on the other tab can advance the shared revision safely.
    if (draft && draft.baseline !== baseline) {
      toast.add({
        type: "error",
        title: "These inputs changed. Discard your draft to reload.",
      });
      return;
    }
    const next = { ...saved, [key]: value };
    mutation.mutate({
      well_id: grid.well_id,
      snapshotId: snapshot.id,
      revision: grid.revision,
      tools: next.assembly,
      operating: key === "assembly" ? grid.operating : next.operating,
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
      (key === "assembly" ? grid.revision === null : grid.operating === null) &&
      JSON.stringify(legacy) !== JSON.stringify(saved[key])
        ? () => commit(legacy as Equipment[K])
        : null,
    equipment: { ...saved, [key]: value },
  };
}
