import { gridStyles } from "@/components/grid-styles";
import { Checkbox } from "@/components/ui/checkbox";
import {
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fmt, type Result } from "@/lib/equipment";
import { cn } from "@/lib/utils";

const volumes = [
  ["steelBbl", "Steel disp."],
  ["internalBbl", "Internal vol."],
  ["closedBbl", "Closed disp."],
] as const;

export function GeometryColumns({ nested }: { nested: boolean }) {
  return (
    <colgroup>
      <col className={nested ? "w-17" : "w-12"} />
      <col className="w-9" />
      <col className={nested ? "w-3" : "w-8"} />
      <col className="w-48" />
      <col className="w-28" />
      <col span={8} />
    </colgroup>
  );
}

function Star() {
  return (
    <span className="text-destructive" title="Required">
      {" "}
      *
    </span>
  );
}

export function GeometryHeader({
  total,
  count,
  onSelectAll,
}: {
  total: number;
  count: number;
  onSelectAll: (checked: boolean) => void;
}) {
  return (
    <TableHeader
      className={`${gridStyles.header} @max-[850px]:block @max-[850px]:[&_tr:first-child]:flex @max-[850px]:[&_tr:last-child]:hidden @max-[850px]:[&_th:nth-child(n+5)]:hidden @max-[850px]:[&_th]:flex @max-[850px]:[&_th]:items-center @max-[850px]:[&_th:first-child]:w-14 @max-[850px]:[&_th:nth-child(2)]:w-9 @max-[850px]:[&_th:nth-child(3)]:w-8`}
    >
      <TableRow>
        <TableHead rowSpan={2} />
        <TableHead rowSpan={2} className="px-0">
          <Checkbox
            aria-label="Select all"
            disabled={!total}
            checked={total > 0 && count === total}
            indeterminate={count > 0 && count < total}
            onCheckedChange={onSelectAll}
          />
        </TableHead>
        <TableHead rowSpan={2} aria-label="Expand components" />
        <TableHead rowSpan={2} className="text-left!">
          Tool type
          <Star />
          <span className={`${gridStyles.unit} @max-[850px]:hidden`}>
            Component name
            <Star />
          </span>
        </TableHead>
        <TableHead
          colSpan={6}
          scope="colgroup"
          className={gridStyles.primaryGroup}
        >
          Tool specifications
        </TableHead>
        <TableHead
          colSpan={3}
          scope="colgroup"
          className={gridStyles.secondaryGroup}
        >
          Full tool volumes
        </TableHead>
      </TableRow>
      <TableRow>
        <TableHead className={gridStyles.column}>
          Mode
          <Star />
        </TableHead>
        {["Length", "OD", "ID"].map((name) => (
          <TableHead key={name} className={gridStyles.column}>
            {name}
            {name !== "ID" && <Star />}
            <span className={gridStyles.unit}>
              {name === "Length" ? "ft" : "in"}
            </span>
          </TableHead>
        ))}
        <TableHead className={gridStyles.column}>
          Weight<span className={gridStyles.unit}>lb/ft</span>
        </TableHead>
        <TableHead className={gridStyles.column}>Grade</TableHead>
        {volumes.map(([key, title]) => (
          <TableHead key={key} className={gridStyles.column}>
            {title}
            <span className={gridStyles.unit}>bbl</span>
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  );
}

export function Calculated({
  data,
}: {
  data?: Result["assembly"]["configured"];
}) {
  return volumes.map(([key, title]) => (
    <TableCell
      key={key}
      className={cn(
        gridStyles.cell,
        gridStyles.secondaryCell,
        "tabular-nums @max-[850px]:w-1/3 @max-[850px]:py-1",
      )}
    >
      <span className="hidden text-[11px] text-muted-foreground @max-[850px]:block">
        {title} (bbl)
      </span>
      {fmt(data?.[key])}
    </TableCell>
  ));
}
