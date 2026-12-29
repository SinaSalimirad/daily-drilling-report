"use client";
import {
  useIsMutating,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "@/components/ui/toast";
import { RecordConflict, type Scope, scopeKey } from "@/lib/records";

type Draft<T> = {
  base: string;
  value: T;
  past: T[];
  future: T[];
  dirty: boolean;
};
type Issue = {
  path: PropertyKey[];
  message: string;
  code: string;
  input?: unknown;
  expected?: string;
  minimum?: number | bigint;
  maximum?: number | bigint;
  inclusive?: boolean;
  divisor?: number | bigint;
};
type Checked<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: Issue[] } };

export function useRecordEditor<T, P, S>(
  scope: Scope,
  source: { key: string; save: (payload: P) => Promise<S> },
  initial: T,
  version: unknown,
  check: (value: T) => Checked<P>,
) {
  const client = useQueryClient();
  const key = [source.key, ...scopeKey(scope)];
  const draftKey = ["record-draft", ...scopeKey(scope), source.key];
  const cache = client.getQueryCache();
  const draft = useSyncExternalStore(
    (notify) => cache.subscribe(notify),
    () => client.getQueryData<Draft<T> | null>(draftKey) ?? null,
    () => null,
  );
  const value = draft ? draft.value : initial;
  const dirty = !!draft?.dirty;
  const base = JSON.stringify(version);
  const editing = useRef("");
  const [submitted, setSubmitted] = useState(false);
  const checked = check(value);
  const errors = new Map<string, string>();
  if (!checked.success) {
    for (const issue of checked.error.issues) {
      const path = issue.path.join(".");
      const missing =
        issue.input === null ||
        issue.input === "" ||
        path === "bit.nozzles" ||
        (path.endsWith(".reading.mud_id") && issue.code === "custom");
      if ((!submitted && missing) || errors.has(path)) continue;
      let message = issue.message;
      if (issue.code === "invalid_type")
        message =
          issue.expected === "int"
            ? "Enter a whole number."
            : "Enter a valid number.";
      if (issue.code === "too_small")
        message = `Enter a value ${issue.inclusive ? "at least" : "greater than"} ${issue.minimum}.`;
      if (issue.code === "too_big")
        message =
          issue.input != null && typeof issue.input === "string"
            ? `Use up to ${issue.maximum} characters.`
            : `Enter a value ${issue.inclusive ? "at most" : "below"} ${issue.maximum}.`;
      if (issue.code === "not_multiple_of")
        message = `Use increments of ${issue.divisor}.`;
      errors.set(
        path,
        missing && issue.code !== "custom" ? "Required" : message,
      );
    }
  }
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const stale = !!draft && draft.base !== base;
  function endEdit() {
    editing.current = "";
  }
  function discard() {
    endEdit();
    setSubmitted(false);
    client.setQueryData(draftKey, null);
  }
  function update(next: T, past: T[], future: T[]) {
    client.setQueryData<Draft<T>>(draftKey, {
      base: draft?.base ?? base,
      value: next,
      past,
      future,
      dirty: stale || JSON.stringify(initial) !== JSON.stringify(next),
    });
  }
  function change(next: T, field = "") {
    const past = draft?.past ?? [];
    update(
      next,
      field && field === editing.current ? past : [...past.slice(-99), value],
      [],
    );
    editing.current = field;
  }
  function step(redo: boolean) {
    endEdit();
    if (!draft) return;
    const { past, future } = draft;
    if (redo && future.length)
      update(future[future.length - 1], [...past, value], future.slice(0, -1));
    if (!redo && past.length)
      update(past[past.length - 1], past.slice(0, -1), [...future, value]);
  }
  const busy = useIsMutating({ mutationKey: key }) > 0;
  const mutation = useMutation({
    mutationKey: key,
    mutationFn: source.save,
    onSuccess: async (saved) => {
      await client.cancelQueries({ queryKey: key });
      client.setQueryData(key, saved);
      discard();
      void client.invalidateQueries({
        queryKey: ["well-results", ...scopeKey(scope)],
      });
      if (scope.snapshot_id)
        void client.invalidateQueries({
          queryKey: ["snapshot", scope.well_id, scope.snapshot_id],
        });
      toast.add({ type: "success", title: "Changes saved" });
    },
    onError: (e) => {
      if (e instanceof RecordConflict)
        void client.invalidateQueries({ queryKey: key });
      toast.add({ type: "error", title: e.message });
    },
  });
  function save() {
    if (busy || !dirty || stale) return;
    setSubmitted(true);
    if (checked.success) mutation.mutate(checked.data);
    else
      toast.add({
        type: "error",
        title: "Correct the highlighted fields before saving.",
      });
  }
  return {
    value,
    change,
    endEdit,
    errors,
    stale,
    actions: {
      busy,
      dirty,
      save,
      discard,
      invalid: stale,
      canUndo: !!draft?.past.length,
      canRedo: !!draft?.future.length,
      undo: () => step(false),
      redo: () => step(true),
    },
  };
}
