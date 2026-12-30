import { Copy, Droplets, Ellipsis, Gauge, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { card } from "@/components/equipment/geometry";
import { EditToolbar } from "@/components/grid-toolbar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  createMud,
  createSample,
  type Field,
  type Mud,
  type Sample,
} from "../_lib/model";
import type { MudEditor } from "../_lib/use-mud-editor";
import { MudTypePicker } from "./mud-type-picker";
import { SampleFields } from "./sample-fields";

function SystemList({
  editor,
  add,
}: {
  editor: MudEditor;
  add: (type: Mud["type"]) => void;
}) {
  const { rows, selected, sample, select, owner, chosen } = editor;
  return (
    <aside className={card}>
      <div className="flex items-center justify-between gap-2 border-b p-3">
        <h2 className="hidden text-sm font-semibold lg:block">
          Systems ({rows.length})
        </h2>
        <select
          className="h-8 min-w-0 flex-1 truncate rounded-lg border px-2 text-sm lg:hidden"
          aria-label="System and sample"
          value={sample?.key ?? selected.key}
          onChange={(event) => {
            const key = event.target.value;
            const row = rows.find(
              (r) => r.key === key || r.samples.some((s) => s.key === key),
            );
            if (row)
              select(
                row,
                row.samples.find((s) => s.key === key),
              );
          }}
        >
          {rows.map((row, i) => {
            const name = `${i + 1} · ${row.type || "Untyped mud"}`;
            return row.samples.length ? (
              <optgroup key={row.key} label={name}>
                {row.samples.map((s, j) => (
                  <option key={s.key} value={s.key}>
                    {name} · #{j + 1}
                    {s.depth && ` · ${s.depth} m`}
                    {s.selected && " · Hydraulics"}
                  </option>
                ))}
              </optgroup>
            ) : (
              <option key={row.key} value={row.key}>
                {name}
              </option>
            );
          })}
        </select>
        <MudTypePicker onSelect={add} />
      </div>
      <div className="hidden max-h-[55vh] divide-y overflow-y-auto lg:block">
        {rows.map((row, i) => (
          <div key={row.key} className="p-1.5">
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-lg p-2.5 text-left text-sm font-medium hover:bg-zinc-50 aria-pressed:bg-emerald-50 aria-pressed:text-emerald-900"
              aria-pressed={selected === row}
              onClick={() => select(row)}
            >
              <span className="text-xs tabular-nums text-muted-foreground">
                {i + 1}
              </span>
              <span className="flex-1">{row.type || "Untyped mud"}</span>
              {owner === row && (
                <Gauge
                  className="size-4 text-emerald-800"
                  aria-label="Used for hydraulics"
                />
              )}
              <span className="shrink-0 text-xs font-normal text-muted-foreground">
                {row.samples.length}{" "}
                {row.samples.length === 1 ? "sample" : "samples"}
              </span>
            </button>
            {selected === row &&
              row.samples.map((s, j) => (
                <button
                  key={s.key}
                  type="button"
                  aria-pressed={sample === s}
                  onClick={() => select(row, s)}
                  className="mt-1 flex w-full items-center gap-2 rounded-lg border border-transparent py-2 pr-2 pl-6 text-left text-xs tabular-nums hover:bg-zinc-50 aria-pressed:border-emerald-200 aria-pressed:text-emerald-900"
                >
                  <span className="shrink-0 font-medium">Sample {j + 1}</span>
                  <span className="flex-1 truncate text-muted-foreground">
                    {[
                      s.depth && `${s.depth} m`,
                      s.mud_weight && `${s.mud_weight} pcf`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {s.selected && (
                    <Gauge
                      className="size-4 shrink-0"
                      aria-label="Used for hydraulics"
                    />
                  )}
                </button>
              ))}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-2 gap-y-1 bg-zinc-50 px-3 py-2 text-xs lg:block lg:space-y-1 lg:border-t lg:p-4">
        <p className="font-medium">Hydraulics sample</p>
        {owner && chosen ? (
          <button
            type="button"
            className="break-all text-left text-emerald-800 hover:underline"
            onClick={() => select(owner, chosen)}
          >
            {owner.type || "Untyped mud"} · Sample{" "}
            {owner.samples.indexOf(chosen) + 1}
            {chosen.mud_weight && ` · ${chosen.mud_weight} pcf`}
          </button>
        ) : (
          <p className="text-muted-foreground">No sample selected</p>
        )}
      </div>
    </aside>
  );
}

function SampleEditor({ editor }: { editor: MudEditor }) {
  const {
    rows,
    selected,
    index,
    sample,
    select,
    changeSamples,
    change,
    choose,
    chosen,
  } = editor;
  const samples = selected.samples;
  function add(source?: Sample) {
    const next = createSample(source);
    changeSamples([...samples, next]);
    select(selected, next);
    requestAnimationFrame(() => document.getElementById("depth")?.focus());
  }
  function edit(field: Field, value: string) {
    // A system can be saved on its own. Only create its first sample on input.
    const current = sample ?? createSample();
    const next = { ...current, [field]: value };
    changeSamples(
      sample ? samples.map((s) => (s === sample ? next : s)) : [next],
      current.key + field,
    );
  }
  return (
    <article className={card}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold">System {index + 1}</h2>
          <MudTypePicker
            value={selected.type}
            onSelect={(type) =>
              change(rows.map((r) => (r === selected ? { ...r, type } : r)))
            }
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 max-[360px]:gap-1 max-[360px]:[&>button]:px-1.5">
          {sample && (
            <>
              <Button variant="outline" size="sm" onClick={() => add()}>
                <Plus />
                Add sample
              </Button>
              <Button variant="outline" size="sm" onClick={() => add(sample)}>
                <Copy />
                Copy sample
              </Button>
            </>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon" aria-label="More actions" />
              }
            >
              <Ellipsis />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-max">
              <DropdownMenuItem
                onClick={() => {
                  const copy = createMud(selected);
                  change([...rows, copy]);
                  select(copy);
                }}
              >
                <Copy />
                Copy system and samples
              </DropdownMenuItem>
              {sample && (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() =>
                    changeSamples(samples.filter((s) => s !== sample))
                  }
                >
                  <Trash2 />
                  Delete sample {samples.indexOf(sample) + 1}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                variant="destructive"
                onClick={() => change(rows.filter((r) => r !== selected))}
              >
                <Trash2 />
                Delete system and all samples
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-zinc-50 px-4 py-3 text-sm">
        {sample ? (
          <>
            <h3 className="font-medium">
              Sample {samples.indexOf(sample) + 1} of {samples.length}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              {chosen && chosen !== sample && (
                <span className="text-xs text-muted-foreground">
                  Replaces the current selection
                </span>
              )}
              <label
                className="flex cursor-pointer items-center gap-2"
                htmlFor="hydraulics"
              >
                <Switch
                  id="hydraulics"
                  checked={sample.selected}
                  onCheckedChange={(on) => choose(sample, on)}
                  className="data-checked:bg-emerald-800"
                />
                Use for hydraulics
              </label>
            </div>
          </>
        ) : (
          <p>
            Enter a measurement to add the first sample, or save the system on
            its own.
          </p>
        )}
      </div>
      <SampleFields editor={editor} change={edit} />
    </article>
  );
}

export function MudForm({ editor }: { editor: MudEditor }) {
  const { rows, selected, actions, select, errors, stale } = editor;
  function add(type: Mud["type"]) {
    const row = { ...createMud(), type };
    editor.change([...rows, row]);
    select(row);
  }
  const issue = [...errors.keys()]
    .find((key) => key.startsWith("rows."))
    ?.split(".");
  const invalid = issue && rows[Number(issue[1])];
  function review() {
    if (!issue || !invalid) return;
    select(invalid, invalid.samples[Number(issue[3])]);
    requestAnimationFrame(() => document.getElementById(issue[4])?.focus());
  }
  return (
    <article
      inert={actions.busy}
      className="space-y-4"
      onKeyDown={(event) => {
        if (
          !(event.ctrlKey || event.metaKey) ||
          !event.currentTarget.contains(event.target as Node)
        )
          return;
        const key = event.key.toLowerCase();
        if (key !== "z" && key !== "y") return;
        event.preventDefault();
        if (key === "y" || event.shiftKey) actions.redo();
        else actions.undo();
      }}
    >
      {selected ? (
        <div className="grid items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
          <SystemList editor={editor} add={add} />
          <SampleEditor editor={editor} />
        </div>
      ) : (
        <div
          className={cn(
            card,
            "flex flex-col items-center gap-3 px-4 py-12 text-center",
          )}
        >
          <Droplets className="size-8 text-emerald-800" />
          <h2 className="font-semibold">Add your first mud system</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Search for a mud type to get started. You can enter sample
            measurements now or later.
          </p>
          <MudTypePicker onSelect={add} />
        </div>
      )}
      {(selected || actions.canUndo || actions.canRedo || stale) && (
        <div
          className={cn(
            card,
            "sticky bottom-2 z-10 shadow-sm max-sm:[&>header]:justify-end max-sm:[&>header]:p-2",
          )}
        >
          {stale ? (
            <p role="alert" className="px-4 pt-3 text-sm text-destructive">
              This data has changed. Discard your draft to load the latest
              version.
            </p>
          ) : invalid && issue ? (
            <button
              type="button"
              onClick={review}
              className="px-4 pt-3 text-sm font-medium text-destructive underline"
            >
              Review system {Number(issue[1]) + 1} · Sample{" "}
              {Number(issue[3]) + 1} ({errors.size}{" "}
              {errors.size === 1 ? "error" : "errors"})
            </button>
          ) : errors.size ? (
            <p role="alert" className="px-4 pt-3 text-sm text-destructive">
              {errors.values().next().value}
            </p>
          ) : null}
          <EditToolbar
            {...actions}
            save={() => {
              actions.save();
              review();
            }}
            title={
              <span className="hidden text-sm font-medium sm:inline">
                All systems &amp; samples
              </span>
            }
          >
            <Link
              href="/rheology"
              className="mr-3 hidden text-sm text-emerald-800 hover:underline sm:inline"
            >
              View rheology →
            </Link>
          </EditToolbar>
        </div>
      )}
    </article>
  );
}
