import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  restrictToParentElement,
  restrictToVerticalAxis,
} from "@dnd-kit/modifiers";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { type ReactNode, useId } from "react";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";

type Move = (from: number, to: number) => void;

export function SortableRows({
  ids,
  move,
  children,
}: {
  ids: string[];
  move: Move;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  return (
    <DndContext
      id={useId()}
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToParentElement, restrictToVerticalAxis]}
      autoScroll={{
        canScroll: (element) =>
          element.matches('[data-slot="table-container"]'),
      }}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id)
          move(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

export function SortableRow({
  id,
  index,
  kind = "section",
  number = index + 1,
  selected,
  activeColor,
  activate,
  move,
  children,
}: {
  id: string;
  index: number;
  kind?: string;
  number?: string | number;
  selected: boolean;
  activeColor?: string;
  activate?: (id: string) => void;
  move: Move;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <TableRow
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        backgroundColor: activeColor ? `${activeColor}19` : undefined,
        boxShadow: activeColor ? `inset 3px 0 ${activeColor}` : undefined,
      }}
      data-state={selected ? "selected" : undefined}
      data-dragging={isDragging || undefined}
      onFocus={() => activate?.(id)}
      onPointerDown={() => activate?.(id)}
      className="data-[state=selected]:bg-emerald-50 data-dragging:relative data-dragging:z-5 data-dragging:bg-emerald-50 data-dragging:shadow-md motion-reduce:transition-none! [&>td]:border-b"
    >
      <TableCell className="p-0">
        <Button
          ref={setActivatorNodeRef}
          variant="ghost"
          size="sm"
          {...attributes}
          {...listeners}
          aria-label={`Move ${kind} ${number}`}
          className="w-full cursor-grab touch-none gap-0 text-xs text-muted-foreground hover:bg-transparent hover:text-muted-foreground active:cursor-grabbing"
          onKeyDown={(event) => {
            if (
              !isDragging &&
              (event.key === "ArrowUp" || event.key === "ArrowDown")
            ) {
              event.preventDefault();
              move(index, index + (event.key === "ArrowUp" ? -1 : 1));
              return;
            }
            listeners?.onKeyDown?.(event);
          }}
        >
          <GripVertical />
          {number}
        </Button>
      </TableCell>
      {children}
    </TableRow>
  );
}
