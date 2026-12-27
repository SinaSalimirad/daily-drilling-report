import {
  createWellboreSchema,
  type WellboreGrid,
  type WellboreRecord,
  wellboreSectionTypeSchema,
} from "@daily-drilling-report/validations";
import type { Column, Section } from "../_types/grid";

const open = (r: Section) => r.section_type === "open_hole";
export const columns: Column[] = [
  {
    id: "section_type",
    label: "Section type",
    options: wellboreSectionTypeSchema.options,
    required: true,
  },
  { id: "top_md", label: "Top MD", unit: "ft" },
  { id: "bottom_md", label: "Bottom MD", unit: "ft" },
  { id: "outer_diameter", label: "OD", unit: "in", disabled: open },
  { id: "inner_diameter", label: "Bore ID", unit: "in" },
  { id: "linear_weight", label: "Weight", unit: "lb/ft", disabled: open },
  { id: "grade", label: "Grade", disabled: open },
  { id: "section_size", label: "Section", unit: "in" },
  { id: "casing_size", label: "Casing", unit: "in" },
  { id: "section_td", label: "TD", unit: "ft" },
];
export function toRow(r?: WellboreRecord): Section {
  return {
    id: r?.id ?? crypto.randomUUID(),
    section_type: r?.section_type ?? "conductor",
    top_md: String(r ? (r.top_md ?? "") : 0),
    bottom_md: String(r?.bottom_md ?? ""),
    outer_diameter: String(r?.outer_diameter ?? ""),
    inner_diameter: String(r?.inner_diameter ?? ""),
    linear_weight: String(r?.linear_weight ?? ""),
    grade: r?.grade ?? "",
    section_size: String(r?.planned?.section_size ?? ""),
    casing_size: String(r?.planned?.casing_size ?? ""),
    section_td: String(r?.planned?.section_td ?? ""),
  };
}
export function numeric(value: string) {
  const text = value.trim();
  return text
    ? /^(?:\d+\.?\d*|\.\d+)$/.test(text)
      ? Number(text)
      : Number.NaN
    : null;
}
export function prepare(
  well_id: string,
  baseline: WellboreRecord[],
  draft: Section[],
) {
  const saved = new Map(baseline.map((r) => [r.id, r]));
  const errors = new Map<string, string>();
  const rows: WellboreGrid["rows"] = [];
  for (const r of draft) {
    const previous = saved.get(r.id);
    const planned = {
      section_size: numeric(r.section_size),
      casing_size: numeric(r.casing_size),
      section_td: numeric(r.section_td),
    };
    const hasPlan = Object.values(planned).some((n) => n !== null);
    const changed = Object.entries(planned).some(
      ([key, value]) =>
        (previous?.planned?.[key as keyof typeof planned] ?? null) !== value,
    );
    const casing = !open(r);
    const parsed = createWellboreSchema.safeParse({
      well_id,
      sort_order: rows.length + 1,
      section_type: r.section_type,
      top_md: numeric(r.top_md),
      bottom_md: numeric(r.bottom_md),
      inner_diameter: numeric(r.inner_diameter),
      outer_diameter: casing ? numeric(r.outer_diameter) : null,
      linear_weight: casing ? numeric(r.linear_weight) : null,
      grade: casing ? r.grade.trim() || null : null,
      planned: changed ? (hasPlan ? planned : null) : undefined,
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues)
        errors.set(r.id + String(issue.path.at(-1)), issue.message);
      continue;
    }
    const {
      well_id: _,
      sort_order: __,
      planned_wellbore_id: ___,
      ...fields
    } = parsed.data;
    if (
      fields.top_md != null &&
      fields.bottom_md != null &&
      fields.bottom_md <= fields.top_md
    )
      errors.set(`${r.id}bottom_md`, "Bottom MD must exceed Top MD.");
    if (
      fields.outer_diameter != null &&
      fields.inner_diameter != null &&
      fields.inner_diameter >= fields.outer_diameter
    )
      errors.set(`${r.id}inner_diameter`, "Bore ID must be smaller than OD.");
    rows.push({ ...fields, id: previous?.id });
  }
  const payload: WellboreGrid = {
    well_id,
    versions: Object.fromEntries(baseline.map((r) => [r.id, r.updated_at])),
    rows,
  };
  return { errors, payload };
}
