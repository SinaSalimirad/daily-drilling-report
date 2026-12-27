import { Copy, Redo2, Save, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

type GridToolbarProps = {
  title: string;
  item: string;
  count: number;
  dirty: boolean;
  busy?: boolean;
  invalid?: boolean;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  remove: () => void;
  duplicate: () => void;
  discard: () => void;
  save: () => void;
};
export function GridToolbar({
  title,
  item,
  count,
  dirty,
  busy,
  invalid,
  canUndo,
  canRedo,
  undo,
  redo,
  remove,
  duplicate,
  discard,
  save,
}: GridToolbarProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2 p-4">
      <div className="flex items-center gap-3">
        <h2 className="font-semibold">{title}</h2>
        {dirty && (
          <span className="text-xs font-medium text-amber-700">
            Unsaved changes
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {(
          [
            [`Delete selected ${item}s`, Trash2, !count, remove],
            [`Duplicate selected ${item}`, Copy, count !== 1, duplicate],
            ["Undo", Undo2, !canUndo, undo],
            ["Redo", Redo2, !canRedo, redo],
          ] as const
        ).map(([name, Icon, disabled, click]) => (
          <Button
            key={name}
            variant="ghost"
            size="icon-sm"
            aria-label={name}
            title={name}
            disabled={disabled}
            onClick={click}
          >
            <Icon />
          </Button>
        ))}
        <Separator orientation="vertical" className="mx-1 data-vertical:h-5" />
        <Button
          size="sm"
          variant="outline"
          disabled={!dirty && !canRedo}
          onClick={discard}
        >
          Discard
        </Button>
        <Button
          size="sm"
          className="bg-[#1b6348] hover:bg-emerald-900"
          disabled={!dirty || invalid}
          onClick={save}
        >
          <Save />
          {busy ? "Saving…" : "Save"}
        </Button>
      </div>
    </header>
  );
}
