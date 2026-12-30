import { Copy, Redo2, Save, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

type EditToolbarProps = {
  title: string | React.ReactElement;
  dirty: boolean;
  busy?: boolean;
  invalid?: boolean;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  discard: () => void;
  save: () => void;
};
export function GridToolbar({
  item,
  count,
  remove,
  duplicate,
  beforeUndo,
  ...actions
}: EditToolbarProps & {
  item: string;
  count: number;
  remove: () => void;
  duplicate: () => void;
  beforeUndo?: React.ReactNode;
}) {
  return (
    <EditToolbar {...actions}>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Delete selected ${item}s`}
        title={`Delete selected ${item}s`}
        disabled={!count}
        onClick={remove}
      >
        <Trash2 />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Duplicate selected ${item}`}
        title={`Duplicate selected ${item}`}
        disabled={count !== 1}
        onClick={duplicate}
      >
        <Copy />
      </Button>
      {beforeUndo}
    </EditToolbar>
  );
}

export function EditToolbar({
  title,
  children,
  dirty,
  busy,
  invalid,
  canUndo,
  canRedo,
  undo,
  redo,
  discard,
  save,
}: EditToolbarProps & { children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2 p-4">
      <div className="flex flex-wrap items-center gap-2">
        {typeof title === "string" ? (
          <h2 className="font-semibold">{title}</h2>
        ) : (
          title
        )}
        {dirty && (
          <span className="text-xs font-medium text-amber-700">
            Unsaved changes
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {children}
        {(
          [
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
        <SaveDiscard {...{ dirty, busy, invalid, canRedo, discard, save }} />
      </div>
    </header>
  );
}

export function SaveDiscard({
  dirty,
  busy,
  invalid,
  canRedo = false,
  discard,
  save,
}: Pick<EditToolbarProps, "dirty" | "busy" | "invalid" | "discard" | "save"> & {
  canRedo?: boolean;
}) {
  return (
    <>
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
    </>
  );
}
