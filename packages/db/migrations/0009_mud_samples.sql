ALTER TABLE "mud" ADD COLUMN "revision" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "mud" ADD COLUMN "sort_order" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "mud" ADD CONSTRAINT "mud_sort_order_positive" CHECK ("mud"."sort_order" > 0);