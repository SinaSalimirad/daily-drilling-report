import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type Mud, types } from "../_lib/model";

const options = [...types, ""] as const;
const label = (type: Mud["type"]) => type || "Untyped mud";

export function MudTypePicker({
  value,
  onSelect,
}: {
  value?: Mud["type"];
  onSelect: (type: Mud["type"]) => void;
}) {
  const add = value === undefined;
  return (
    <Combobox.Root<Mud["type"]>
      items={options}
      value={value ?? null}
      itemToStringLabel={label}
      autoHighlight
      onValueChange={(next) => {
        if (next !== null && next !== value) onSelect(next);
      }}
    >
      <Combobox.Trigger
        aria-label={add ? "Add system" : "Change mud type"}
        render={
          <Button
            variant={add ? "default" : "outline"}
            className={add ? "bg-[#1b6348] hover:bg-emerald-900" : ""}
          />
        }
      >
        {add ? (
          <>
            <Plus /> Add system
          </>
        ) : (
          <>
            {label(value)} <ChevronDown />
          </>
        )}
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={6} align="start" className="z-50">
          <Combobox.Popup className="flex max-h-(--available-height) w-72 max-w-(--available-width) flex-col overflow-hidden rounded-xl border bg-popover text-sm shadow-lg">
            <div className="flex items-center gap-2 border-b p-3">
              <Search className="size-4 text-muted-foreground" />
              <Combobox.Input
                className="min-w-0 flex-1 outline-none"
                aria-label="Search mud types"
                placeholder="Search mud types…"
              />
            </div>
            <Combobox.Empty className="text-muted-foreground not-empty:p-3">
              No matching mud types
            </Combobox.Empty>
            <Combobox.List className="max-h-64 overflow-y-auto overscroll-contain p-1 empty:hidden">
              {(type: Mud["type"]) => (
                <Combobox.Item
                  key={type}
                  value={type}
                  className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 data-highlighted:bg-emerald-50 data-highlighted:text-emerald-900"
                >
                  {label(type)}
                  <Combobox.ItemIndicator>
                    <Check className="size-4" />
                  </Combobox.ItemIndicator>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
