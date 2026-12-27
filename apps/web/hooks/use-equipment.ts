"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  assemblyKey,
  SaveConflict,
  saveAssembly,
  toTools,
} from "@/app/assembly/_lib/assembly-api";
import { history } from "@/app/wellbore/_lib/grid";
import { toast } from "@/components/ui/toast";
import { blank } from "@/lib/equipment";
import type { Equipment, Scope } from "@/types/equipment.type";

function load(storage: string): Equipment {
  try {
    const raw = localStorage.getItem(storage);
    return raw ? JSON.parse(raw) : blank;
  } catch {
    return blank;
  }
}
export function useEquipment<K extends keyof Equipment>(
  { storage, grid }: Scope,
  key: K,
) {
  "use no memo";
  const client = useQueryClient();
  const draftKey = ["equipment-draft", storage, key];
  const localKey = ["local-operating", storage];
  const { data: local } = useQuery({
    queryKey: localKey,
    queryFn: () => load(storage),
    initialData: () => load(storage),
    staleTime: Infinity,
  });
  const saved: Equipment = {
    assembly: toTools(grid),
    operating: local.operating,
  };
  type Draft = { value: Equipment[K]; revision: string | null };
  const [draft, setDraft] = useState<Draft | null>(() => {
    const cached = client.getQueryData<Draft | null>(draftKey);
    if (cached !== undefined) return cached;
    // Offer pre-API browser data as a draft only for a never-saved report.
    if (key === "assembly" && grid.revision === null && local.assembly?.length)
      return { value: local[key], revision: null };
    return null;
  });
  function updateDraft(next: Draft | null) {
    setDraft(next);
    client.setQueryData(draftKey, next);
  }
  const value = draft?.value ?? saved[key];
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
    updateDraft(
      JSON.stringify(next) === JSON.stringify(saved[key])
        ? null
        : { value: next, revision: draft ? draft.revision : grid.revision },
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
      const queryKey = assemblyKey(result);
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, result);
      reset();
      toast.add({ type: "success", title: "Assembly saved" });
    },
    onError: (error) => {
      if (error instanceof SaveConflict)
        void client.invalidateQueries({ queryKey: assemblyKey(grid) });
      toast.add({ type: "error", title: error.message });
    },
  });
  function save() {
    if (!dirty || mutation.isPending) return;
    const next = { ...saved, [key]: value };
    if (key === "assembly") {
      mutation.mutate({
        well_id: grid.well_id,
        date: grid.date,
        revision: draft ? draft.revision : grid.revision,
        tools: next.assembly,
      });
      return;
    }
    try {
      const updated = { ...load(storage), operating: next.operating };
      localStorage.setItem(storage, JSON.stringify(updated));
      client.setQueryData(localKey, updated);
      reset();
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
    equipment: { ...saved, [key]: value },
  };
}
