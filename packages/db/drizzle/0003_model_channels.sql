-- flux-pm v2 阶段 4C 迁移：模型通道与全局/项目/任务三级模型分配
-- 由 drizzle-kit generate 生成结构（meta/0003_snapshot.json 为结构快照），手工改为可重复执行：
-- 只新增表/索引，不删除或修改已有表与数据。
CREATE TABLE IF NOT EXISTS "model_channels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"provider" varchar(40) DEFAULT 'openai_compatible' NOT NULL,
	"preset" varchar(40),
	"base_url" text NOT NULL,
	"api_key_encrypted" text,
	"api_key_mask" varchar(32),
	"default_model" varchar(160) NOT NULL,
	"models" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"capabilities" jsonb DEFAULT '["chat","coding"]'::jsonb NOT NULL,
	"supports_tools" boolean DEFAULT true NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"timeout_ms" integer,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "model_channels_name_unique" UNIQUE("name"),
	CONSTRAINT "model_channels_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "model_bindings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scope" varchar(20) NOT NULL,
	"scope_id" varchar(80) NOT NULL,
	"kind" varchar(20) NOT NULL,
	"channel_id" uuid,
	"model" varchar(160),
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "model_bindings_channel_id_model_channels_id_fk" FOREIGN KEY ("channel_id") REFERENCES "public"."model_channels"("id") ON DELETE set null ON UPDATE no action,
	CONSTRAINT "model_bindings_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "model_bindings_scope_kind_unique" ON "model_bindings" USING btree ("scope","scope_id","kind");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "model_bindings_channel_id_idx" ON "model_bindings" USING btree ("channel_id");
