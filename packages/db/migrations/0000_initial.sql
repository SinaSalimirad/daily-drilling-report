CREATE TYPE "public"."assembly_mode" AS ENUM('simple', 'detailed');--> statement-breakpoint
CREATE TYPE "public"."tool" AS ENUM('drill_pipe', 'heavy_weight_drill_pipe', 'drill_collar', 'drill_bit', 'mud_motor', 'stabilizer', 'mwd', 'lwd', 'drilling_jar', 'reamer', 'crossover_sub', 'float_sub', 'bit_sub', 'other');--> statement-breakpoint
CREATE TYPE "public"."mud_type" AS ENUM('Drill Water', 'Bentonite Mud', 'Salt Mud', 'Salt Saturate Mud', 'KCl/Salt Mud', 'Inhibited Mud', 'HPHT Mud', 'Low Weight Mud', 'NaCl Brine', 'CaBr2 Brine', 'CaCl2 Brine', 'CaCl2 / NaCl', 'Oil Base Mud', 'PHG PILL', 'HI VIS PILL', 'LCM PILL', 'Low Vis Pill', 'KILL MUD', 'SLUG PILL', 'High pH PILL', 'PIPE LAX PILL', 'KCl PILL', 'Inhibition PILL', 'Detergent PILL', 'Solution', 'CMT Solution', 'LPM PILL', 'Contingency PILL', 'Invert Emulsion Mud');--> statement-breakpoint
CREATE TYPE "public"."pit_status" AS ENUM('active', 'reserved', 'not mud');--> statement-breakpoint
CREATE TYPE "public"."section_type" AS ENUM('conductor', 'surface_casing', 'intermediate_casing', 'production_casing', 'intermediate_liner', 'production_liner', 'open_hole');--> statement-breakpoint
CREATE TABLE "assembly" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sort_order" integer NOT NULL,
	"tool" "tool" NOT NULL,
	"mode" "assembly_mode" DEFAULT 'simple' NOT NULL,
	"length" numeric(10, 4),
	"inner_diameter" numeric(7, 4),
	"outer_diameter" numeric(7, 4),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assembly_id_mode_unique" UNIQUE("id","mode"),
	CONSTRAINT "assembly_sort_order_positive" CHECK ("assembly"."sort_order" > 0),
	CONSTRAINT "assembly_dimensions_by_mode" CHECK (
    ("assembly"."mode" = 'simple' AND "assembly"."length" IS NOT NULL AND "assembly"."length" > 0)
    OR ("assembly"."mode" = 'detailed' AND "assembly"."length" IS NULL
      AND "assembly"."inner_diameter" IS NULL AND "assembly"."outer_diameter" IS NULL)
  ),
	CONSTRAINT "assembly_diameters" CHECK ("assembly"."inner_diameter" >= 0 AND "assembly"."outer_diameter" >= 0)
);
--> statement-breakpoint
CREATE TABLE "assembly_section" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assembly_id" uuid NOT NULL,
	"assembly_mode" "assembly_mode" DEFAULT 'detailed' NOT NULL,
	"sort_order" integer NOT NULL,
	"length" numeric(10, 4) NOT NULL,
	"inner_diameter" numeric(7, 4),
	"outer_diameter" numeric(7, 4),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assembly_section_assembly_id_sort_order_unique" UNIQUE("assembly_id","sort_order"),
	CONSTRAINT "assembly_section_sort_order_positive" CHECK ("assembly_section"."sort_order" > 0),
	CONSTRAINT "section_detailed_only" CHECK ("assembly_section"."assembly_mode" = 'detailed'),
	CONSTRAINT "section_dimensions" CHECK ("assembly_section"."length" > 0 AND "assembly_section"."inner_diameter" >= 0 AND "assembly_section"."outer_diameter" >= 0)
);
--> statement-breakpoint
CREATE TABLE "mud" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mud_type" "mud_type",
	"well_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mud_id_well_id_unique" UNIQUE("id","well_id")
);
--> statement-breakpoint
CREATE TABLE "mud_property" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sort_order" integer NOT NULL,
	"depth" numeric(7, 2),
	"flowline_temp" numeric(5, 2),
	"mud_weight" numeric(7, 4),
	"funnel_vis" integer,
	"rpm_600" numeric(5, 2),
	"rpm_300" numeric(5, 2),
	"rpm_6" numeric(5, 2),
	"rpm_3" numeric(5, 2),
	"gel_10_sec" numeric(5, 2),
	"gel_10_min" numeric(5, 2),
	"hthp_fl" numeric(7, 2),
	"chlorides" integer,
	"total_hardness" integer,
	"electrical_stability" integer,
	"pom" numeric(6, 3),
	"mud_id" uuid NOT NULL,
	"snapshot_id" uuid,
	"well_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mud_property_sort_order_positive" CHECK ("mud_property"."sort_order" > 0),
	CONSTRAINT "mud_property_depth_nonnegative" CHECK ("mud_property"."depth" >= 0),
	CONSTRAINT "mud_property_mud_weight_nonnegative" CHECK ("mud_property"."mud_weight" >= 0),
	CONSTRAINT "mud_property_funnel_vis_nonnegative" CHECK ("mud_property"."funnel_vis" >= 0),
	CONSTRAINT "mud_property_rpm_600_nonnegative" CHECK ("mud_property"."rpm_600" >= 0),
	CONSTRAINT "mud_property_rpm_300_nonnegative" CHECK ("mud_property"."rpm_300" >= 0),
	CONSTRAINT "mud_property_rpm_6_nonnegative" CHECK ("mud_property"."rpm_6" >= 0),
	CONSTRAINT "mud_property_rpm_3_nonnegative" CHECK ("mud_property"."rpm_3" >= 0),
	CONSTRAINT "mud_property_gel_10_sec_nonnegative" CHECK ("mud_property"."gel_10_sec" >= 0),
	CONSTRAINT "mud_property_gel_10_min_nonnegative" CHECK ("mud_property"."gel_10_min" >= 0),
	CONSTRAINT "mud_property_hthp_fl_nonnegative" CHECK ("mud_property"."hthp_fl" >= 0),
	CONSTRAINT "mud_property_chlorides_nonnegative" CHECK ("mud_property"."chlorides" >= 0),
	CONSTRAINT "mud_property_total_hardness_nonnegative" CHECK ("mud_property"."total_hardness" >= 0),
	CONSTRAINT "mud_property_electrical_stability_nonnegative" CHECK ("mud_property"."electrical_stability" >= 0),
	CONSTRAINT "mud_property_pom_nonnegative" CHECK ("mud_property"."pom" >= 0)
);
--> statement-breakpoint
CREATE TABLE "pit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sort_order" integer NOT NULL,
	"name" varchar(128) DEFAULT 'untitled' NOT NULL,
	"capacity" numeric(10, 4),
	"well_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pit_id_well_id_unique" UNIQUE("id","well_id"),
	CONSTRAINT "pit_capacity_nonnegative" CHECK ("pit"."capacity" >= 0),
	CONSTRAINT "pit_sort_order_positive" CHECK ("pit"."sort_order" > 0)
);
--> statement-breakpoint
CREATE TABLE "pit_reading" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"volume" numeric(10, 4),
	"mud_weight" numeric(7, 4),
	"status" "pit_status" NOT NULL,
	"is_onloop" boolean DEFAULT false NOT NULL,
	"pit_id" uuid NOT NULL,
	"mud_id" uuid,
	"snapshot_id" uuid,
	"well_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pit_reading_volume_nonnegative" CHECK ("pit_reading"."volume" >= 0),
	CONSTRAINT "pit_reading_mud_weight_nonnegative" CHECK ("pit_reading"."mud_weight" >= 0)
);
--> statement-breakpoint
CREATE TABLE "pump" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sort_order" integer NOT NULL,
	"model" varchar(128),
	"stroke_length" numeric(7, 4) NOT NULL,
	"well_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pump_id_well_id_unique" UNIQUE("id","well_id"),
	CONSTRAINT "pump_sort_order_positive" CHECK ("pump"."sort_order" > 0),
	CONSTRAINT "pump_stroke_length_positive" CHECK ("pump"."stroke_length" > 0)
);
--> statement-breakpoint
CREATE TABLE "pump_reading" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"efficiency_percent" numeric(5, 2) NOT NULL,
	"liner_diameter" numeric(7, 4) NOT NULL,
	"spm" integer,
	"pump_id" uuid NOT NULL,
	"snapshot_id" uuid,
	"well_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pump_reading_efficiency_percent_range" CHECK ("pump_reading"."efficiency_percent" > 0 AND "pump_reading"."efficiency_percent" <= 100),
	CONSTRAINT "pump_reading_liner_diameter_positive" CHECK ("pump_reading"."liner_diameter" > 0),
	CONSTRAINT "pump_reading_spm_nonnegative" CHECK ("pump_reading"."spm" >= 0)
);
--> statement-breakpoint
CREATE TABLE "snapshot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"date" date NOT NULL,
	"report_no" integer NOT NULL,
	"well_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "snapshot_id_well_id_unique" UNIQUE("id","well_id"),
	CONSTRAINT "snapshot_well_id_date_unique" UNIQUE("well_id","date"),
	CONSTRAINT "snapshot_well_id_report_no_unique" UNIQUE("well_id","report_no")
);
--> statement-breakpoint
CREATE TABLE "well" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(128) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planned_wellbore" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"section_size" numeric(7, 4),
	"casing_size" numeric(7, 4),
	"section_td" numeric(10, 4),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wellbore" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sort_order" integer NOT NULL,
	"section_type" "section_type" NOT NULL,
	"bottom_md" numeric(10, 4),
	"inner_diameter" numeric(7, 4),
	"outer_diameter" numeric(7, 4),
	"linear_weight" numeric(7, 4),
	"grade" varchar(64),
	"planned_wellbore_id" uuid,
	"well_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wellbore_sort_order_positive" CHECK ("wellbore"."sort_order" > 0)
);
--> statement-breakpoint
ALTER TABLE "assembly_section" ADD CONSTRAINT "assembly_section_assembly_id_assembly_mode_assembly_id_mode_fk" FOREIGN KEY ("assembly_id","assembly_mode") REFERENCES "public"."assembly"("id","mode") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mud" ADD CONSTRAINT "mud_well_id_well_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."well"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mud_property" ADD CONSTRAINT "mud_property_well_id_well_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."well"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mud_property" ADD CONSTRAINT "mud_property_mud_id_well_id_mud_id_well_id_fk" FOREIGN KEY ("mud_id","well_id") REFERENCES "public"."mud"("id","well_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mud_property" ADD CONSTRAINT "mud_property_snapshot_id_well_id_snapshot_id_well_id_fk" FOREIGN KEY ("snapshot_id","well_id") REFERENCES "public"."snapshot"("id","well_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pit" ADD CONSTRAINT "pit_well_id_well_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."well"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pit_reading" ADD CONSTRAINT "pit_reading_well_id_well_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."well"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pit_reading" ADD CONSTRAINT "pit_reading_pit_id_well_id_pit_id_well_id_fk" FOREIGN KEY ("pit_id","well_id") REFERENCES "public"."pit"("id","well_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pit_reading" ADD CONSTRAINT "pit_reading_mud_id_well_id_mud_id_well_id_fk" FOREIGN KEY ("mud_id","well_id") REFERENCES "public"."mud"("id","well_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pit_reading" ADD CONSTRAINT "pit_reading_snapshot_id_well_id_snapshot_id_well_id_fk" FOREIGN KEY ("snapshot_id","well_id") REFERENCES "public"."snapshot"("id","well_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pump" ADD CONSTRAINT "pump_well_id_well_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."well"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pump_reading" ADD CONSTRAINT "pump_reading_well_id_well_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."well"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pump_reading" ADD CONSTRAINT "pump_reading_pump_id_well_id_pump_id_well_id_fk" FOREIGN KEY ("pump_id","well_id") REFERENCES "public"."pump"("id","well_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pump_reading" ADD CONSTRAINT "pump_reading_snapshot_id_well_id_snapshot_id_well_id_fk" FOREIGN KEY ("snapshot_id","well_id") REFERENCES "public"."snapshot"("id","well_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "snapshot" ADD CONSTRAINT "snapshot_well_id_well_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."well"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wellbore" ADD CONSTRAINT "wellbore_planned_wellbore_id_planned_wellbore_id_fk" FOREIGN KEY ("planned_wellbore_id") REFERENCES "public"."planned_wellbore"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wellbore" ADD CONSTRAINT "wellbore_well_id_well_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."well"("id") ON DELETE no action ON UPDATE no action;