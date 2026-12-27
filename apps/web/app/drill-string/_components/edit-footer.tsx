import { Redo2, Save, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { useEquipment } from "@/hooks/use-equipment";
export function EditFooter({
  actions: a,
  invalid,
}: {
  actions: ReturnType<typeof useEquipment>["actions"];
  invalid: boolean;
}) {
  if (!a.dirty && !a.canUndo && !a.canRedo) return null;
  return (
    <footer className="flex flex-wrap items-center justify-end gap-1 border-t px-4 py-2">
      {a.dirty && (
        <span className="mr-auto text-xs text-amber-700">Unsaved changes</span>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Undo"
        disabled={!a.canUndo}
        onClick={a.undo}
      >
        <Undo2 />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Redo"
        disabled={!a.canRedo}
        onClick={a.redo}
      >
        <Redo2 />
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={!a.dirty && !a.canRedo}
        onClick={a.discard}
      >
        Discard
      </Button>
      <Button
        size="sm"
        className="bg-[#1b6348] hover:bg-emerald-900"
        disabled={!a.dirty || invalid}
        onClick={a.save}
      >
        <Save />
        Save
      </Button>
    </footer>
  );
}
