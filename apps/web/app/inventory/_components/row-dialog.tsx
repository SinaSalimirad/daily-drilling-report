"use client";
import { packageKey } from "@daily-drilling-report/calc";
import {
  createInventorySchema,
  type InventoryQuery,
  updateInventorySchema,
} from "@daily-drilling-report/validations";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { EditDialog } from "@/components/records/edit-dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { packageText, productsQuery, type StockRow } from "@/lib/products";
import { unwrap } from "@/lib/records";

export type RowEdit = { row?: StockRow; remove?: boolean };
const fields = [
  ["initial", "Initial stock"],
  ["received", "Received"],
  ["used", "Used"],
  ["returned", "Returned"],
] as const;

function ProductPicker({ rows }: { rows: StockRow[] }) {
  const list = useQuery(productsQuery);
  const [search, setSearch] = useState("");
  const existing = new Set(
    rows.map((row) => row.product_id ?? packageKey(row.product)),
  );
  const available = (list.data ?? []).filter(
    (product) =>
      !existing.has(product.id) && !existing.has(packageKey(product)),
  );
  const options = available.filter((product) =>
    product.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <div className="col-span-2 grid gap-2">
      <label htmlFor="product-search">
        Product
        <Input
          id="product-search"
          type="search"
          placeholder="Search products…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>
      <select
        aria-label="Choose product"
        name="product_id"
        className="h-9 w-full rounded-lg border bg-background px-2"
        required
        defaultValue=""
      >
        <option value="" disabled>
          {list.isPending
            ? "Loading…"
            : options.length
              ? "Choose a product"
              : available.length
                ? "No matching products"
                : "No more products available"}
        </option>
        {options.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} · {packageText(p)}
            {p.specific_gravity !== null ? ` · SG ${p.specific_gravity}` : ""}
          </option>
        ))}
      </select>
      {list.isError && (
        <p role="alert" className="text-destructive">
          {list.error.message}
        </p>
      )}
      {list.isSuccess && !available.length && (
        <p className="text-muted-foreground">
          Add products in the product list first.
        </p>
      )}
    </div>
  );
}

export function RowDialog({
  query,
  rows,
  row,
  remove,
  close,
}: RowEdit & { query: InventoryQuery; rows: StockRow[]; close: () => void }) {
  const client = useQueryClient();
  const [initial, setInitial] = useState(row?.initial.toString() ?? "");
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      if (row && remove)
        return unwrap(
          await api.inventory({ id: row.id }).delete(null, { query }),
        );
      const counts = Object.fromEntries(
        fields
          .filter(
            ([key]) =>
              form.get(key) !== "" && Number(form.get(key)) !== row?.[key],
          )
          .map(([key]) => [key, Number(form.get(key))]),
      );
      if (row && Object.keys(counts).length === 0) return;
      if (row)
        return unwrap(
          await api
            .inventory({ id: row.id })
            .patch(updateInventorySchema.parse(counts), { query }),
        );
      const input = createInventorySchema.parse({
        ...counts,
        product_id: form.get("product_id"),
      });
      return unwrap(await api.inventory.post(input, { query }));
    },
    onSuccess: async (saved) => {
      if (!saved) return close();
      await Promise.all([
        client.invalidateQueries({ queryKey: ["inventory", query.well_id] }),
        query.snapshot_id &&
          client.invalidateQueries({
            queryKey: ["snapshot", query.well_id, query.snapshot_id],
          }),
      ]);
      toast.add({
        type: "success",
        title: remove ? "Inventory row removed" : "Inventory row saved",
      });
      close();
    },
  });
  const title = remove ? "Remove row" : row ? "Edit row" : "New row";
  const target = query.snapshot_id ? "the open report" : "the current well";
  return (
    <EditDialog
      title={title}
      action={remove ? "Remove row" : row ? "Save changes" : "Add row"}
      remove={remove}
      close={close}
      description={
        remove && row
          ? `Remove ${row.product.name} from ${target}? The product will stay in the catalog.`
          : row
            ? `${row.product.name} · ${packageText(row.product)} · Changes apply to ${target}.`
            : "Leave initial stock blank to carry over the last closing balance for this product and well."
      }
      submit={save.mutate}
      pending={save.isPending}
      error={save.error}
    >
      {!remove && (
        <>
          {!row && <ProductPicker rows={rows} />}
          {fields.map(([key, label]) => (
            <label key={key} htmlFor={key}>
              {label}
              <Input
                name={key}
                id={key}
                type="number"
                min={0}
                max={Math.max(1_000_000, row?.[key] ?? 0)}
                step={1}
                required={!!row}
                placeholder={key === "initial" ? "Previous balance" : "0"}
                {...(key === "initial"
                  ? {
                      value: initial,
                      onChange: (e) => setInitial(e.target.value),
                    }
                  : { defaultValue: row?.[key] })}
              />
            </label>
          ))}
          {row?.previous_stock != null &&
            row.previous_stock >= 0 &&
            row.previous_stock <= 1_000_000 && (
              <button
                className="col-span-2 text-left text-sm text-emerald-800 hover:underline"
                type="button"
                onClick={() => setInitial(String(row.previous_stock))}
              >
                Use previous closing balance ({row.previous_stock}) as initial
                stock
              </button>
            )}
        </>
      )}
    </EditDialog>
  );
}
