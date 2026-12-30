import { assemblyToolSchema } from "@daily-drilling-report/validations";
import { BookOpen, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { numeric } from "@/app/wellbore/_lib/model";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { diameterErrors, toolName } from "@/lib/equipment";
import type { Tool, ToolKind } from "@/types/equipment.type";
import { newPart } from "../_lib/model";

type Entry = {
  tool: ToolKind;
  od: string;
  bore: string;
  weight: string;
  grade: string;
  name: string;
};
const standard: Entry[] = [
  ...[
    ["4", "3.34", "14"],
    ["4", "3.24", "15.7"],
    ["4.5", "3.826", "16.6"],
    ["4.5", "3.64", "20"],
    ["5", "4.276", "19.5"],
  ].map(([od, bore, weight]) => ({
    tool: "drill_pipe" as const,
    od,
    bore,
    weight,
    grade: "S-135",
    name: "",
  })),
  ...[
    ["6.25", "2.8125", "84"],
    ["7.25", "2.8125", "120"],
  ].map(([od, bore, weight]) => ({
    tool: "drill_collar" as const,
    od,
    bore,
    weight,
    grade: "",
    name: "",
  })),
];
const key = "dmr.equipment.library.v1";
const fields = [
  ["name", "Library name"],
  ["od", "OD (in)"],
  ["bore", "ID (in)"],
  ["weight", "Weight (lb/ft)"],
  ["grade", "Grade"],
] as const;
const empty: Entry = {
  tool: "drill_pipe",
  name: "",
  od: "",
  bore: "",
  weight: "",
  grade: "",
};
function valid(entry: Entry) {
  return (
    entry &&
    assemblyToolSchema.safeParse(entry.tool).success &&
    fields.every(
      ([k]) =>
        typeof entry[k] === "string" &&
        entry[k].length <= (k === "grade" ? 40 : 64),
    ) &&
    !Object.keys(diameterErrors(entry)).length &&
    (!entry.weight ||
      (Number.isFinite(numeric(entry.weight)) && Number(entry.weight) > 0))
  );
}
export function EquipmentLibrary({ add }: { add: (tool: Tool) => void }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("Standard");
  const [query, search] = useState("");
  const [mine, setMine] = useState<Entry[]>([]);
  const [draft, setDraft] = useState(empty);
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? "[]");
      setMine(data.filter(valid));
    } catch {
      toast.add({
        type: "error",
        title: "Could not read the library on this browser.",
      });
    }
  }
  function store(entries: Entry[]) {
    try {
      localStorage.setItem(key, JSON.stringify(entries));
      setMine(entries);
      return true;
    } catch {
      toast.add({
        type: "error",
        title: "Browser storage unavailable. Could not save library.",
      });
      return false;
    }
  }
  function insert({ tool, od, bore, weight, grade }: Entry) {
    add({ ...newPart(), tool, od, bore, weight, grade, parts: [] });
    setOpen(false);
  }
  const entries = tab === "Standard" ? standard : mine;
  const matches = entries.filter((e) =>
    [toolName(e.tool), e.name, e.od, e.bore, e.grade, e.weight]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const errors = diameterErrors(draft);
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (v) {
          load();
          search("");
        }
        setOpen(v);
      }}
    >
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        <BookOpen />
        Equipment library
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
        <DialogTitle>Equipment library</DialogTitle>
        <DialogDescription>
          Add a copy to the assembly, then set its length or adjust its
          specifications.
        </DialogDescription>
        <div className="flex flex-wrap gap-1">
          {["Standard", "My library", "Custom"].map((t) => (
            <Button
              key={t}
              size="sm"
              variant={tab === t ? "default" : "ghost"}
              aria-pressed={tab === t}
              onClick={() => {
                setTab(t);
                search("");
              }}
            >
              {t}
            </Button>
          ))}
        </div>
        {tab === "Custom" ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs">
                Tool type
                <select
                  className="h-9 rounded-md border bg-background px-2 text-sm"
                  value={draft.tool}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      tool: assemblyToolSchema.parse(e.target.value),
                    })
                  }
                >
                  {assemblyToolSchema.options.map((tool) => (
                    <option key={tool} value={tool}>
                      {toolName(tool)}
                    </option>
                  ))}
                </select>
              </label>
              {fields.map(([k, label]) => (
                <label
                  htmlFor={`library-${k}`}
                  key={k}
                  className="grid gap-1 text-xs"
                >
                  {label}
                  <Input
                    id={`library-${k}`}
                    value={draft[k]}
                    placeholder={k === "od" ? "Required" : "Optional"}
                    inputMode={
                      k === "grade" || k === "name" ? "text" : "decimal"
                    }
                    maxLength={k === "grade" ? 40 : 64}
                    onChange={(e) =>
                      setDraft({ ...draft, [k]: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
            {draft.od && !valid(draft) && (
              <p role="alert" className="text-xs text-destructive">
                {errors.od ?? errors.bore ?? "Enter a positive weight."}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                disabled={!valid(draft)}
                onClick={() => {
                  if (store([...mine, draft])) {
                    setTab("My library");
                    setDraft(empty);
                  }
                }}
              >
                Save to my library
              </Button>
              <Button disabled={!valid(draft)} onClick={() => insert(draft)}>
                <Plus />
                Add tool
              </Button>
            </div>
          </>
        ) : (
          <>
            <Input
              type="search"
              aria-label="Search equipment"
              placeholder="Search equipment, size or grade"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <ul className="divide-y rounded-lg border">
              {matches.map((e, i) => (
                <li
                  className="flex items-center gap-2 px-3 hover:bg-emerald-50"
                  key={entries.indexOf(e)}
                >
                  <button
                    type="button"
                    className="flex flex-1 cursor-pointer items-center justify-between gap-2 py-3 text-left"
                    onClick={() => insert(e)}
                  >
                    <span>
                      <b>
                        {e.name || toolName(e.tool)} · {e.od}″
                      </b>
                      <span className="block text-xs text-muted-foreground">
                        {[
                          e.name && toolName(e.tool),
                          e.bore && `ID ${e.bore}″`,
                          e.weight && `${e.weight} lb/ft`,
                          e.grade,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <Plus className="size-4 text-emerald-800" />
                  </button>
                  {tab === "My library" && (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Remove library item ${i + 1}`}
                      onClick={() => store(mine.filter((item) => item !== e))}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </li>
              ))}
              {!matches.length && (
                <li className="p-4 text-sm text-muted-foreground">
                  {entries.length
                    ? "No matching equipment."
                    : "Save a custom tool to reuse it here."}
                </li>
              )}
            </ul>
            {tab === "Standard" && (
              <p className="text-xs text-muted-foreground">
                Body dimensions only. Verify against the actual tool sheet.
                Sources ·{" "}
                <a
                  className="underline"
                  href="https://imexcanada.com/wp-content/uploads/2014/06/Imex-Drill-Pipe-Brochure-Final-2.pdf#page=8"
                  target="_blank"
                  rel="noreferrer"
                >
                  IMEX drill pipe
                </a>{" "}
                ·{" "}
                <a
                  className="underline"
                  href="https://www.sunnda.com/drilling-products/oil-country-tubular-goods/drill-collars.php"
                  target="_blank"
                  rel="noreferrer"
                >
                  Sunnda collars
                </a>
              </p>
            )}
          </>
        )}
        {tab !== "Standard" && (
          <p className="text-xs text-muted-foreground">
            My library is stored in this browser. Removing an entry leaves saved
            reports unchanged.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
