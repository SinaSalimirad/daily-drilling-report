CREATE TYPE "public"."product_origin" AS ENUM('origin', 'foreign');--> statement-breakpoint
CREATE TYPE "public"."product_unit" AS ENUM('kg', 'lb', 'mt', 'gal', 'l', 'm3', 'bbl', 'bulk', 'drum', 'can', 'sxs', 'bb', 'equipment');--> statement-breakpoint
CREATE TABLE "inventory" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"well_id" uuid,
	"snapshot_id" uuid,
	"initial" integer DEFAULT 0 NOT NULL,
	"used" integer DEFAULT 0 NOT NULL,
	"received" integer DEFAULT 0 NOT NULL,
	"returned" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inventory_snapshot_requires_well" CHECK ("inventory"."snapshot_id" IS NULL OR "inventory"."well_id" IS NOT NULL),
	CONSTRAINT "inventory_initial_nonnegative" CHECK ("inventory"."initial" >= 0),
	CONSTRAINT "inventory_used_nonnegative" CHECK ("inventory"."used" >= 0),
	CONSTRAINT "inventory_received_nonnegative" CHECK ("inventory"."received" >= 0),
	CONSTRAINT "inventory_returned_nonnegative" CHECK ("inventory"."returned" >= 0)
);
--> statement-breakpoint
CREATE TABLE "organization" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "organization_name_valid" CHECK ("organization"."name" <> '' AND "organization"."name" !~ '^[[:space:]]|[[:space:]]$')
);
--> statement-breakpoint
CREATE TABLE "metadata_product" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"origin" "product_origin" NOT NULL,
	"price" numeric(14, 5),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "metadata_product_price_nonnegative" CHECK ("metadata_product"."price" >= 0 AND "metadata_product"."price" <> 'NaN'::numeric)
);
--> statement-breakpoint
CREATE TABLE "product" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"unit" "product_unit" NOT NULL,
	"size" numeric(12, 3) NOT NULL,
	"specific_gravity" numeric(6, 3),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_name_valid" CHECK ("product"."name" <> '' AND "product"."name" !~ '^[[:space:]]|[[:space:]]$'),
	CONSTRAINT "product_size_positive" CHECK ("product"."size" > 0 AND "product"."size" <> 'NaN'::numeric),
	CONSTRAINT "product_sg_positive" CHECK ("product"."specific_gravity" > 0 AND "product"."specific_gravity" <> 'NaN'::numeric),
	CONSTRAINT "product_equipment_measures" CHECK ("product"."unit" <> 'equipment' OR ("product"."size" = trunc("product"."size") AND "product"."specific_gravity" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "project" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_name_valid" CHECK ("project"."name" <> '' AND "project"."name" !~ '^[[:space:]]|[[:space:]]$')
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"username" varchar(255) NOT NULL,
	"password_hash" text,
	"image" text,
	"role" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_name_valid" CHECK ("user"."name" <> '' AND "user"."name" !~ '^[[:space:]]|[[:space:]]$'),
	CONSTRAINT "user_username_valid" CHECK ("user"."username" <> '' AND "user"."username" !~ '^[[:space:]]|[[:space:]]$'),
	CONSTRAINT "user_password_hash_valid" CHECK ("user"."password_hash" <> '' AND "user"."password_hash" !~ '^[[:space:]]|[[:space:]]$'),
	CONSTRAINT "user_role_valid" CHECK ("user"."role" <> '' AND "user"."role" !~ '^[[:space:]]|[[:space:]]$')
);
--> statement-breakpoint
ALTER TABLE "inventory" ADD CONSTRAINT "inventory_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory" ADD CONSTRAINT "inventory_well_id_well_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."well"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory" ADD CONSTRAINT "inventory_snapshot_id_well_id_snapshot_id_well_id_fk" FOREIGN KEY ("snapshot_id","well_id") REFERENCES "public"."snapshot"("id","well_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metadata_product" ADD CONSTRAINT "metadata_product_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "inventory_well_product_unique" ON "inventory" USING btree ("well_id","product_id") WHERE "inventory"."snapshot_id" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "inventory_daily_product_unique" ON "inventory" USING btree ("well_id","snapshot_id","product_id") WHERE "inventory"."snapshot_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "inventory_product_idx" ON "inventory" USING btree ("product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "organization_name_unique" ON "organization" USING btree (lower("name"));--> statement-breakpoint
CREATE INDEX "metadata_product_product_idx" ON "metadata_product" USING btree ("product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "product_unique" ON "product" USING btree (lower("name"),"unit","size",coalesce("specific_gravity", 0));--> statement-breakpoint
CREATE UNIQUE INDEX "user_username_unique" ON "user" USING btree (lower("username"));