"use client";
import { productKind } from "@daily-drilling-report/calc";
import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { card, heading } from "@/components/equipment/geometry";
import { Loading } from "@/components/records/workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  originText,
  packageText,
  priceText,
  productsQuery,
} from "@/lib/products";
import { ProductDialog, type ProductEdit } from "./_components/product-dialog";

const pageSize = 10;
export default function ProductsPage() {
  const list = useQuery(productsQuery);
  const [search, setSearch] = useState("");
  const [index, setIndex] = useState(0);
  const [edit, setEdit] = useState<ProductEdit | null>(null);
  const rows = (list.data ?? []).filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const pages = Math.ceil(rows.length / pageSize);
  const page = Math.max(0, Math.min(index, pages - 1));
  return (
    <section className="min-w-0 flex-1 space-y-5 bg-zinc-50 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Product list
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Global catalog for all wells
          </p>
        </div>
        <Button
          className="bg-[#1b6348] hover:bg-emerald-900"
          onClick={() => setEdit({})}
        >
          <Plus /> New product
        </Button>
      </header>
      {!list.data ? (
        <Loading query={list} />
      ) : (
        <article className={card}>
          <div className={heading}>
            <Input
              className="max-w-sm"
              type="search"
              aria-label="Search products"
              placeholder="Search products…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setIndex(0);
              }}
            />
            <span className="text-sm text-muted-foreground">
              {rows.length} products
            </span>
          </div>
          <Table className="text-[13px] tabular-nums [&_td]:px-4 [&_th]:px-4">
            <TableHeader className="border-y bg-zinc-50 text-xs">
              <TableRow>
                {[
                  "Name",
                  "Package",
                  "Specific gravity",
                  "Kind",
                  "Origin",
                  "Unit price (€)",
                ].map((title) => (
                  <TableHead key={title}>{title}</TableHead>
                ))}
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows
                .slice(page * pageSize, (page + 1) * pageSize)
                .map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">
                      {product.name}
                    </TableCell>
                    <TableCell>{packageText(product)}</TableCell>
                    <TableCell>{product.specific_gravity ?? "—"}</TableCell>
                    <TableCell>
                      <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-900 capitalize">
                        {productKind(product.unit)}
                      </span>
                    </TableCell>
                    <TableCell>{originText(product.origin)}</TableCell>
                    <TableCell>{priceText(product.price)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${product.name}`}
                        onClick={() => setEdit({ product })}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive"
                        aria-label={`Delete ${product.name}`}
                        onClick={() => setEdit({ product, remove: true })}
                      >
                        <Trash2 />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              {!rows.length && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-24 text-center text-muted-foreground"
                  >
                    {search
                      ? "No matching products."
                      : "No products yet. Use New product to add one."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          {pages > 1 && (
            <footer className="flex items-center justify-end gap-3 border-t p-3 text-sm">
              <Button
                size="sm"
                variant="outline"
                disabled={!page}
                onClick={() => setIndex(page - 1)}
              >
                Previous
              </Button>
              {page + 1} / {pages}
              <Button
                size="sm"
                variant="outline"
                disabled={page + 1 === pages}
                onClick={() => setIndex(page + 1)}
              >
                Next
              </Button>
            </footer>
          )}
        </article>
      )}
      {edit && <ProductDialog {...edit} close={() => setEdit(null)} />}
    </section>
  );
}
