-- flux-pm v2 阶段 2A 迁移：projects 增加创建向导字段、技术方案与项目空间准备状态
-- 由 drizzle-kit generate 生成（meta/0001_snapshot.json 为结构快照），并手工加固为可重复执行：
-- 只新增可空列/带默认值的列/索引，不删除已有列或数据，兼容阶段 1 的项目与测试。
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "idea_summary" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "target_audience" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "product_type" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "cycle" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "team_size" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "tech_plan" jsonb;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "repo_status" text DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "repo_error" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "gitee_program_id" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "repos" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "provisioned_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "projects_repo_status_idx" ON "projects" USING btree ("repo_status");
