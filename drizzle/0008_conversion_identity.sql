ALTER TABLE "leads" ADD COLUMN "request_id" uuid;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "conversion_id" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "tracking_sessions" ADD COLUMN "channel_conversions" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_request_id_unique" UNIQUE("request_id");