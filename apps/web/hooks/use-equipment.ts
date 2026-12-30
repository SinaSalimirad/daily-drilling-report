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
  type Draft = {
    legacyId: string;
    assembly?: { value: Equipment["assembly"]; baseline: string };
    operating?: { value: Equipment["operating"]; baseline: string };
  };
  // Keep the converted pipe ID stable even if operating inputs are saved first.
  const [draft, setDraft] = useState<Draft>(
    () =>
      client.getQueryData<Draft>(draftKey) ?? { legacyId: crypto.randomUUID() },
  );
  const saved = fromGrid(grid, draft.legacyId);
  const value: Equipment = {
    assembly: draft.assembly?.value ?? saved.assembly,
    operating: draft.operating?.value ?? saved.operating,
  };
  const [stack] = useState(() => history<Equipment["assembly"]>());
  const cell = useRef("");
  const dirty = !!draft.assembly || !!draft.operating;
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function updateDraft(next: Draft) {
    setDraft(next);
    client.setQueryData(draftKey, next);
  }
  function change<K extends keyof Equipment>(key: K, next: Equipment[K]) {
    const baseline = JSON.stringify(saved[key]);
    return JSON.stringify(next) === baseline
      ? undefined
      : { value: next, baseline: draft[key]?.baseline ?? baseline };
  }
  function update(assembly: Equipment["assembly"]) {
    updateDraft({ ...draft, assembly: change("assembly", assembly) });
  }
  function commit(assembly: Equipment["assembly"], field = "") {
    if (!field || cell.current !== field) stack.record(value.assembly);
    cell.current = field;
    update(assembly);
  }
  function endEdit() {
    cell.current = "";
  }
  function reset(key: keyof Equipment) {
    if (key === "assembly") {
      stack.clear();
      endEdit();
    }
    updateDraft({ ...draft, [key]: undefined });
  }
  const mutation = useMutation({
    mutationFn: (key: keyof Equipment) =>
      saveAssembly({
        well_id: grid.well_id,
        snapshotId: snapshot.id,
        revision: grid.revision,
        // Both editors share a revision. Never send the other editor's draft.
        equipment: { ...saved, [key]: value[key] },
      }),
    onSuccess: async (result, key) => {
      if (snapshot.id) await snapshot.update({ assembly: result });
      else {
        const queryKey = assemblyKey(result);
        await client.cancelQueries({ queryKey });
        client.setQueryData(queryKey, result);
      }
      void client.invalidateQueries({
        queryKey: ["well-results", grid.well_id],
      });
      reset(key);
      toast.add({
        type: "success",
        title: key === "assembly" ? "Tools saved" : "Operating inputs saved",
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
  function save(key: keyof Equipment) {
    const pending = draft[key];
    if (!pending || mutation.isPending) return;
    if (pending.baseline !== JSON.stringify(saved[key])) {
      toast.add({
        type: "error",
        title: "These inputs changed. Discard your draft to reload.",
      });
      return;
    }
    mutation.mutate(key);
  }
  const actions = {
    dirty: !!draft.assembly,
    save: () => save("assembly"),
    discard: () => reset("assembly"),
    busy: mutation.isPending && mutation.variables === "assembly",
    canUndo: stack.canUndo,
    canRedo: stack.canRedo,
    undo: () => {
      endEdit();
      update(stack.undo(value.assembly));
    },
    redo: () => {
      endEdit();
      update(stack.redo(value.assembly));
    },
  };
  return {
    value,
    commit,
    endEdit,
    actions,
    busy: mutation.isPending,
    operatingActions: {
      dirty: !!draft.operating,
      busy: mutation.isPending && mutation.variables === "operating",
      save: () => save("operating"),
      discard: () => reset("operating"),
    },
    editOperating: (operating: Equipment["operating"]) =>
      updateDraft({ ...draft, operating: change("operating", operating) }),
    importLegacy:
      !snapshot.id &&
      !dirty &&
      legacy &&
      (grid.revision === null || grid.operating === null) &&
      JSON.stringify(legacy) !== JSON.stringify(saved)
        ? () => {
            const assembly = change("assembly", legacy.assembly);
            if (assembly) stack.record(value.assembly);
            updateDraft({
              ...draft,
              assembly,
              operating: change("operating", legacy.operating),
            });
          }
        : null,
  };
}
