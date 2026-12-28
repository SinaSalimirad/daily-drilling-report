ALTER TABLE "pump" ADD COLUMN "revision" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "pump" ADD COLUMN "routed" boolean;--> statement-breakpoint
CREATE UNIQUE INDEX "pump_reading_current_unique" ON "pump_reading" USING btree ("pump_id") WHERE "pump_reading"."snapshot_id" IS NULL;