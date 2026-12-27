export const gridStyles = {
  layout:
    "grid min-w-0 items-start gap-5 min-[1330px]:grid-cols-[minmax(0,1fr)_290px]",
  panel:
    "min-w-0 overflow-hidden rounded-xl border bg-background shadow-xs [&>[data-slot=table-container]]:max-h-[51vh] [&>[data-slot=table-container]]:scroll-pt-24",
  table:
    "min-w-[955px] table-fixed border-separate border-spacing-0 text-[13px]",
  header:
    "sticky top-0 z-10 bg-zinc-50 [&_th]:border-y [&_th]:text-center [&_th]:text-xs [&_th]:font-semibold",
  primaryGroup: "h-9 border-l bg-emerald-50 text-emerald-900",
  secondaryGroup: "h-9 border-l bg-sky-50 text-sky-900",
  column: "h-12 border-t-0! border-l px-0",
  unit: "block text-[11px] font-normal text-muted-foreground",
  add: "h-12 w-full justify-start rounded-none px-4 text-emerald-900 hover:bg-emerald-50",
  empty: "px-5 pt-5 text-sm text-muted-foreground",
  footer:
    "flex flex-wrap justify-between gap-2 border-t bg-zinc-50 px-4 py-3 text-xs text-muted-foreground",
  input:
    "h-11 rounded-none border-0 px-1 text-center tabular-nums shadow-none focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-inset aria-invalid:ring-2 aria-invalid:ring-inset md:text-[13px]",
  select:
    "w-full rounded-none border-0 shadow-none focus-visible:ring-inset data-[size=default]:h-11",
  cell: "border-l p-0 text-center",
  secondaryCell: "bg-sky-50/40",
} as const;
