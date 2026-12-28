CREATE TABLE "bit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"grid_id" uuid NOT NULL,
	"bit_type" varchar(128),
	"diameter_in" numeric(7, 4) NOT NULL,
	"discharge_coefficient" numeric(8, 6) DEFAULT 0.95 NOT NULL,
	"known_tfa_in2" numeric(14, 8),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bit_grid_id_unique" UNIQUE("grid_id"),
	CONSTRAINT "bit_type_valid" CHECK ("bit"."bit_type" <> '' AND "bit"."bit_type" !~ '^[[:space:]]|[[:space:]]$'),
	CONSTRAINT "bit_diameter_in_positive" CHECK ("bit"."diameter_in" > 0 AND "bit"."diameter_in" <> 'NaN'::numeric),
	CONSTRAINT "bit_discharge_coefficient_positive" CHECK ("bit"."discharge_coefficient" > 0 AND "bit"."discharge_coefficient" <> 'NaN'::numeric),
	CONSTRAINT "bit_known_tfa_in2_positive" CHECK ("bit"."known_tfa_in2" > 0 AND "bit"."known_tfa_in2" <> 'NaN'::numeric)
);
--> statement-breakpoint
CREATE TABLE "nozzle" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bit_id" uuid NOT NULL,
	"sort_order" integer NOT NULL,
	"size" numeric(7, 4) NOT NULL,
	"count" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "nozzle_bit_id_sort_order_unique" UNIQUE("bit_id","sort_order"),
	CONSTRAINT "nozzle_sort_order_positive" CHECK ("nozzle"."sort_order" > 0),
	CONSTRAINT "nozzle_count_positive" CHECK ("nozzle"."count" > 0),
	CONSTRAINT "nozzle_size_positive" CHECK ("nozzle"."size" > 0 AND "nozzle"."size" <> 'NaN'::numeric)
);
--> statement-breakpoint
ALTER TABLE "bit" ADD CONSTRAINT "bit_grid_id_assembly_grid_id_fk" FOREIGN KEY ("grid_id") REFERENCES "public"."assembly_grid"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nozzle" ADD CONSTRAINT "nozzle_bit_id_bit_id_fk" FOREIGN KEY ("bit_id") REFERENCES "public"."bit"("id") ON DELETE cascade ON UPDATE no action;