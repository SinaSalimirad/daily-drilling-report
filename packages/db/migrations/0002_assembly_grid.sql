CREATE TABLE "assembly_grid" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"well_id" uuid NOT NULL,
	"date" date NOT NULL,
	"revision" uuid DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assembly_grid_well_id_date_unique" UNIQUE("well_id","date")
);
--> statement-breakpoint
ALTER TABLE "assembly" ADD COLUMN "grid_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "assembly_section" ADD COLUMN "name" varchar(128) NOT NULL;--> statement-breakpoint
ALTER TABLE "assembly_grid" ADD CONSTRAINT "assembly_grid_well_id_well_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."well"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assembly" ADD CONSTRAINT "assembly_grid_id_assembly_grid_id_fk" FOREIGN KEY ("grid_id") REFERENCES "public"."assembly_grid"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assembly" ADD CONSTRAINT "assembly_grid_id_sort_order_unique" UNIQUE("grid_id","sort_order");