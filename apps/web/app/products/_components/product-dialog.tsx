"use client";
import { productKind } from "@daily-drilling-report/calc";
import {
  PRODUCT_ORIGINS,
  PRODUCT_UNITS,
  type Product,
  productInputSchema,
} from "@daily-drilling-report/validations";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { EditDialog } from "@/components/records/edit-dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { originText, packageText } from "@/lib/products";
import { unwrap } from "@/lib/records";

export type ProductEdit = { product?: Product; remove?: boolean };
const selectStyle =
  "h-9 rounded-lg border bg-background px-2 text-sm font-normal";
const units = PRODUCT_UNITS.filter((unit) => productKind(unit) === "bulk");

export function ProductDialog({
  product,
  remove,
  close,
}: ProductEdit & { close: () => void }) {
  const [kind, setKind] = useState(productKind(product?.unit ?? "kg"));
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      if (remove && product)
        return unwrap(await api.products({ id: product.id }).delete());
      const number = (field: string) =>
        form.get(field) ? Number(form.get(field)) : null;
      const parsed = productInputSchema.safeParse({
        name: form.get("name"),
        unit:
          kind === "dimensional"
            ? "m2"
            : kind === "equipment"
              ? "equipment"
              : form.get("unit"),
        size: number("size") ?? 1,
        specific_gravity: number("specific_gravity"),
        length_m: number("length_m"),
        width_m: number("width_m"),
        origin: form.get("origin"),
        price: number("price"),
      });
      if (!parsed.success) throw Error(parsed.error.issues[0].message);
      return product
        ? unwrap(await api.products({ id: product.id }).put(parsed.data))
        : unwrap(await api.products.post(parsed.data));
    },
    onSuccess: async () => {
      await Promise.all(
        ["products", "inventory"].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      );
      toast.add({
        type: "success",
        title: remove ? "Product deleted" : "Product saved",
      });
      close();
    },
  });
  const title = remove
    ? "Delete product"
    : product
      ? "Edit product"
      : "New product";
  return (
    <EditDialog
      title={title}
      action={
        remove ? "Delete product" : product ? "Save changes" : "Create product"
      }
      remove={remove}
      description={
        remove && product
          ? `Delete ${product.name} (${packageText(product)}) from the global catalog?`
          : "Products and prices are shared by all wells. Saved reports keep their own copy."
      }
      close={close}
      submit={save.mutate}
      pending={save.isPending}
      error={save.error}
    >
      {!remove && (
        <>
          <label htmlFor="product-name" className="col-span-2">
            Product name
            <Input
              id="product-name"
              name="name"
              required
              maxLength={255}
              defaultValue={product?.name}
              placeholder="e.g. Barite"
            />
          </label>
          <label>
            Kind
            <select
              className={selectStyle}
              value={kind}
              onChange={(e) => setKind(e.target.value as typeof kind)}
            >
              <option value="bulk">Bulk</option>
              <option value="dimensional">Dimensional</option>
              <option value="equipment">Equipment</option>
            </select>
          </label>
          <label>
            Origin
            <select
              className={selectStyle}
              name="origin"
              defaultValue={product?.origin}
            >
              {PRODUCT_ORIGINS.map((o) => (
                <option key={o} value={o}>
                  {originText(o)}
                </option>
              ))}
            </select>
          </label>
          {kind === "bulk" && (
            <>
              <label htmlFor="product-size">
                Package size
                <Input
                  id="product-size"
                  type="number"
                  name="size"
                  required
                  min="0.001"
                  step="0.001"
                  max="999999999.999"
                  defaultValue={product?.size}
                />
              </label>
              <label>
                Package unit
                <select
                  className={selectStyle}
                  name="unit"
                  defaultValue={product?.unit}
                >
                  {units.map((unit) => (
                    <option key={unit}>{unit}</option>
                  ))}
                </select>
              </label>
              <label htmlFor="product-specific_gravity">
                Specific gravity
                <Input
                  id="product-specific_gravity"
                  type="number"
                  name="specific_gravity"
                  min="0.001"
                  step="0.001"
                  max="999.999"
                  placeholder="Optional"
                  defaultValue={product?.specific_gravity ?? ""}
                />
              </label>
            </>
          )}
          {kind === "dimensional" && (
            <>
              <label htmlFor="product-length_m">
                Length (m)
                <Input
                  id="product-length_m"
                  type="number"
                  name="length_m"
                  required
                  min="0.01"
                  step="0.01"
                  max="999999.99"
                  defaultValue={product?.length_m ?? ""}
                />
              </label>
              <label htmlFor="product-width_m">
                Width (m)
                <Input
                  id="product-width_m"
                  type="number"
                  name="width_m"
                  required
                  min="0.01"
                  step="0.01"
                  max="999999.99"
                  defaultValue={product?.width_m ?? ""}
                />
              </label>
            </>
          )}
          {kind === "equipment" && (
            <label htmlFor="product-size">
              Units per package
              <Input
                id="product-size"
                type="number"
                name="size"
                min="1"
                max="999999999"
                required
                defaultValue={product?.unit === "equipment" ? product.size : 1}
              />
            </label>
          )}
          <label htmlFor="product-price">
            Price (€ /{" "}
            {kind === "dimensional"
              ? "m²"
              : kind === "equipment"
                ? "unit per day"
                : "package"}
            )
            <Input
              id="product-price"
              type="number"
              name="price"
              min="0"
              step="0.00001"
              max="999999999.99999"
              placeholder="Optional"
              defaultValue={product?.price ?? ""}
            />
          </label>
        </>
      )}
    </EditDialog>
  );
}
