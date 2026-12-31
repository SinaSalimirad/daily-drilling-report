import { desc, eq, getTableColumns } from "drizzle-orm";
import { db } from "../client";
import { metadataProduct, product } from "../schema";

type Fields = Omit<
  typeof product.$inferSelect,
  "id" | "created_at" | "updated_at"
> &
  Pick<typeof metadataProduct.$inferSelect, "origin" | "price">;

export const latestMetadata = [
  desc(metadataProduct.updated_at),
  desc(metadataProduct.id),
];

function catalog() {
  // A legacy product can have several metadata records. Use its latest price.
  const latest = db
    .selectDistinctOn([metadataProduct.product_id])
    .from(metadataProduct)
    .orderBy(metadataProduct.product_id, ...latestMetadata)
    .as("latest");
  const { created_at, updated_at, ...fields } = getTableColumns(product);
  return db
    .select({
      ...fields,
      origin: latest.origin,
      price: latest.price,
      metadata_id: latest.id,
    })
    .from(product)
    .leftJoin(latest, eq(latest.product_id, product.id));
}

export const productRepository = {
  list() {
    return catalog().orderBy(product.name, product.id);
  },
  async find(id: string) {
    const [row] = await catalog().where(eq(product.id, id));
    return row;
  },
  save({ origin, price, ...fields }: Fields, id?: string) {
    return db.transaction(async (tx) => {
      const [row] = id
        ? await tx
            .update(product)
            .set(fields)
            .where(eq(product.id, id))
            .returning()
        : await tx.insert(product).values(fields).returning();
      if (!row) return;
      const [meta] = await tx
        .select({ id: metadataProduct.id })
        .from(metadataProduct)
        .where(eq(metadataProduct.product_id, row.id))
        .orderBy(...latestMetadata)
        .limit(1);
      if (meta)
        await tx
          .update(metadataProduct)
          .set({ origin, price })
          .where(eq(metadataProduct.id, meta.id));
      else
        await tx
          .insert(metadataProduct)
          .values({ product_id: row.id, origin, price });
      return { id: row.id, ...fields, origin, price };
    });
  },
  remove(id: string) {
    return db.transaction(async (tx) => {
      await tx
        .delete(metadataProduct)
        .where(eq(metadataProduct.product_id, id));
      const [row] = await tx
        .delete(product)
        .where(eq(product.id, id))
        .returning({ id: product.id });
      return row;
    });
  },
};
