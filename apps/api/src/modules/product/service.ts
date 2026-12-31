import { productRepository } from "@daily-drilling-report/db";
import type { Product, ProductInput } from "@daily-drilling-report/validations";

export class ProductNotFound extends Error {}

type Row = Awaited<ReturnType<typeof productRepository.list>>[number];
function serialize({ metadata_id, origin, ...fields }: Row): Product {
  return { ...fields, origin: origin ?? "origin" };
}

export const productService = {
  async list() {
    return (await productRepository.list()).map(serialize);
  },
  async get(id: string) {
    const row = await productRepository.find(id);
    if (!row) throw new ProductNotFound();
    return serialize(row);
  },
  async save(input: ProductInput, id?: string) {
    const row = await productRepository.save(input, id);
    if (!row) throw new ProductNotFound();
    return row;
  },
  async remove(id: string) {
    const row = await productRepository.remove(id);
    if (!row) throw new ProductNotFound();
    return row;
  },
};
