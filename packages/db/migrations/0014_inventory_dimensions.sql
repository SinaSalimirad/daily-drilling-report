ALTER TYPE "public"."product_unit" ADD VALUE 'm2';--> statement-breakpoint
DROP INDEX "product_unique";--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN "length_m" numeric(8, 2);--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN "width_m" numeric(8, 2);--> statement-breakpoint
CREATE UNIQUE INDEX "product_unique" ON "product" USING btree (lower("name"),"unit","size",coalesce("specific_gravity", 0),coalesce("length_m", 0),coalesce("width_m", 0));--> statement-breakpoint
ALTER TABLE "product" ADD CONSTRAINT "product_dimensions" CHECK (CASE WHEN "product"."unit"::text = 'm2' THEN
        "product"."size" = 1 AND "product"."specific_gravity" IS NULL AND
        coalesce("product"."length_m", 0) > 0 AND "product"."length_m" <> 'NaN'::numeric AND
        coalesce("product"."width_m", 0) > 0 AND "product"."width_m" <> 'NaN'::numeric
        ELSE "product"."length_m" IS NULL AND "product"."width_m" IS NULL END);