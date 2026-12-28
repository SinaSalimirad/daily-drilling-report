ALTER TABLE "pit_reading" ALTER COLUMN "is_onloop" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "pit_reading" ALTER COLUMN "is_onloop" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "pit" ADD COLUMN "revision" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "pit_reading_current_unique" ON "pit_reading" USING btree ("pit_id") WHERE "pit_reading"."snapshot_id" IS NULL;--> statement-breakpoint

-- Keep legacy readings intact. Enforce the new rules on insert and update.
ALTER TABLE "pit_reading" ADD CONSTRAINT "pit_reading_route" CHECK ("pit_reading"."status" = 'active' OR "pit_reading"."is_onloop" IS FALSE) NOT VALID;--> statement-breakpoint
ALTER TABLE "pit_reading" ADD CONSTRAINT "pit_reading_mud" CHECK (CASE WHEN "pit_reading"."status" = 'not mud' THEN "pit_reading"."mud_id" IS NULL ELSE coalesce("pit_reading"."volume",0) = 0 OR "pit_reading"."mud_id" IS NOT NULL END) NOT VALID;
