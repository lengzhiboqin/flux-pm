-- flux-pm v2.1（0005）迁移：开放注册开关、个人模型通道、系统模型申请审批
-- 由 drizzle-kit generate 生成结构基线（meta/0005_snapshot.json 为结构快照），手工改为可重复执行：
-- 只新增表/列/索引/约束，不删除或修改已有业务数据；已有 model_channels 名称唯一约束替换为两个部分唯一索引。
-- 既有系统模型（owner_user_id IS NULL）保留，requestable 默认 true；已有用户/项目/任务/绑定数据不受影响。

CREATE TABLE IF NOT EXISTS "app_settings" (
	"key" varchar(120) PRIMARY KEY NOT NULL,
	"value" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "model_access_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"channel_id" uuid NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"decision_note" text DEFAULT '' NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "model_channels" ADD COLUMN IF NOT EXISTS "owner_user_id" uuid;
--> statement-breakpoint
ALTER TABLE "model_channels" ADD COLUMN IF NOT EXISTS "requestable" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE "model_channels" DROP CONSTRAINT IF EXISTS "model_channels_name_unique";
--> statement-breakpoint
DROP INDEX IF EXISTS "model_channels_name_unique";
--> statement-breakpoint
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM pg_constraint WHERE conname = 'model_channels_owner_user_id_users_id_fk'
	) THEN
		ALTER TABLE "model_channels"
			ADD CONSTRAINT "model_channels_owner_user_id_users_id_fk"
			FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id")
			ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM pg_constraint WHERE conname = 'model_access_requests_user_id_users_id_fk'
	) THEN
		ALTER TABLE "model_access_requests"
			ADD CONSTRAINT "model_access_requests_user_id_users_id_fk"
			FOREIGN KEY ("user_id") REFERENCES "public"."users"("id")
			ON DELETE cascade ON UPDATE no action;
	END IF;
	IF NOT EXISTS (
		SELECT 1 FROM pg_constraint WHERE conname = 'model_access_requests_channel_id_model_channels_id_fk'
	) THEN
		ALTER TABLE "model_access_requests"
			ADD CONSTRAINT "model_access_requests_channel_id_model_channels_id_fk"
			FOREIGN KEY ("channel_id") REFERENCES "public"."model_channels"("id")
			ON DELETE cascade ON UPDATE no action;
	END IF;
	IF NOT EXISTS (
		SELECT 1 FROM pg_constraint WHERE conname = 'model_access_requests_decided_by_users_id_fk'
	) THEN
		ALTER TABLE "model_access_requests"
			ADD CONSTRAINT "model_access_requests_decided_by_users_id_fk"
			FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id")
			ON DELETE set null ON UPDATE no action;
	END IF;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "model_access_requests_user_channel_unique" ON "model_access_requests" USING btree ("user_id","channel_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "model_access_requests_status_idx" ON "model_access_requests" USING btree ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "model_access_requests_channel_id_idx" ON "model_access_requests" USING btree ("channel_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "model_access_requests_user_id_idx" ON "model_access_requests" USING btree ("user_id");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "model_channels_system_name_unique" ON "model_channels" USING btree ("name") WHERE "owner_user_id" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "model_channels_owner_name_unique" ON "model_channels" USING btree ("owner_user_id","name") WHERE "owner_user_id" IS NOT NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "model_channels_owner_user_id_idx" ON "model_channels" USING btree ("owner_user_id");
--> statement-breakpoint
INSERT INTO "app_settings" ("key", "value")
VALUES ('registration_enabled', 'true'::jsonb)
ON CONFLICT ("key") DO NOTHING;
