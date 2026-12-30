import {
  type MudResponse,
  mudGridSchema,
} from "@daily-drilling-report/validations";
import { useState } from "react";
import { useRecordEditor } from "@/hooks/use-record-editor";
import { muds, type Scope } from "@/lib/records";
import { type Mud, payload, type Sample, toMuds } from "./model";

// Saving a new record replaces its draft key with a server ID, in the same order.
type Selection = { key: string; position: number };
function selection<T extends { key: string; id?: string }>(
  rows: T[],
  row: T,
): Selection {
  const index = rows.indexOf(row);
  return {
    key: row.key,
    position: row.id ? -1 : index < 0 ? rows.length : index,
  };
}
function locate<T extends { key: string }>(rows: T[], active?: Selection) {
  if (!active) return;
  return rows.find((r) => r.key === active.key) ?? rows[active.position];
}

export function useMudEditor(
  scope: Scope,
  data: MudResponse,
  properties: boolean,
) {
  const editor = useRecordEditor(
    scope,
    muds,
    toMuds(data),
    data.versions,
    (rows) =>
      mudGridSchema.safeParse(
        {
          ...scope,
          versions: data.versions,
          rows: rows.map(payload),
        },
        { reportInput: true },
      ),
  );
  const rows = editor.value;
  const owner = rows.find((r) => r.samples.some((s) => s.selected));
  const chosen = owner?.samples.find((s) => s.selected);
  const [active, setActive] = useState<{
    mud: Selection;
    sample?: Selection;
  }>();
  const selected =
    locate(rows, active?.mud) ?? (properties ? owner : undefined) ?? rows[0];
  const index = rows.indexOf(selected);
  const samples = selected?.samples ?? [];
  const sample =
    locate(samples, active?.sample) ??
    samples.find((s) => s.selected) ??
    samples[0];
  function select(row: Mud, target?: Sample) {
    setActive({
      mud: selection(rows, row),
      sample: target && selection(row.samples, target),
    });
  }
  function choose(target: Sample, on: boolean) {
    select(selected, target);
    editor.change(
      rows.map((r) => ({
        ...r,
        samples: r.samples.map((s) => ({
          ...s,
          selected: on && s === target,
        })),
      })),
    );
  }
  function changeSamples(next: Sample[], field?: string) {
    editor.change(
      rows.map((r) => (r === selected ? { ...r, samples: next } : r)),
      field,
    );
  }
  return {
    ...editor,
    rows,
    owner,
    chosen,
    selected,
    index,
    sample,
    select,
    choose,
    changeSamples,
  };
}

export type MudEditor = ReturnType<typeof useMudEditor>;
