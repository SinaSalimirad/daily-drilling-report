CREATE TABLE "hydraulics" (
	"well_id" uuid PRIMARY KEY NOT NULL,
	"revision" uuid DEFAULT gen_random_uuid() NOT NULL,
	"rop_ft_hr" numeric(10, 4),
	"motor_loss_psi" numeric(10, 4),
	"downhole_tools_loss_psi" numeric(10, 4),
	"surface_equipment_loss_psi" numeric(10, 4),
	"cutting_diameter_in" numeric(7, 4),
	"cutting_thickness_in" numeric(7, 4),
	"cutting_specific_gravity" numeric(7, 4),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hydraulics_rop_ft_hr_nonnegative" CHECK ("hydraulics"."rop_ft_hr" >= 0 AND "hydraulics"."rop_ft_hr" <> 'NaN'::numeric),
	CONSTRAINT "hydraulics_motor_loss_psi_nonnegative" CHECK ("hydraulics"."motor_loss_psi" >= 0 AND "hydraulics"."motor_loss_psi" <> 'NaN'::numeric),
	CONSTRAINT "hydraulics_downhole_tools_loss_psi_nonnegative" CHECK ("hydraulics"."downhole_tools_loss_psi" >= 0 AND "hydraulics"."downhole_tools_loss_psi" <> 'NaN'::numeric),
	CONSTRAINT "hydraulics_surface_equipment_loss_psi_nonnegative" CHECK ("hydraulics"."surface_equipment_loss_psi" >= 0 AND "hydraulics"."surface_equipment_loss_psi" <> 'NaN'::numeric),
	CONSTRAINT "hydraulics_cutting_diameter_in_positive" CHECK ("hydraulics"."cutting_diameter_in" > 0 AND "hydraulics"."cutting_diameter_in" <> 'NaN'::numeric),
	CONSTRAINT "hydraulics_cutting_thickness_in_positive" CHECK ("hydraulics"."cutting_thickness_in" > 0 AND "hydraulics"."cutting_thickness_in" <> 'NaN'::numeric),
	CONSTRAINT "hydraulics_cutting_specific_gravity_positive" CHECK ("hydraulics"."cutting_specific_gravity" > 0 AND "hydraulics"."cutting_specific_gravity" <> 'NaN'::numeric)
);
--> statement-breakpoint
ALTER TABLE "hydraulics" ADD CONSTRAINT "hydraulics_well_id_well_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."well"("id") ON DELETE no action ON UPDATE no action;