-- flux-pm v2 阶段 4A 迁移：任务执行队列与运行结果摘要
-- 由 drizzle-kit generate 生成（meta/0002_snapshot.json 为结构快照），并手工加固为可重复执行：
-- 只新增可空列，不删除/修改已有列或数据，兼容阶段 1/2/3 的数据与测试。
ALTER TABLE "job_runs" ADD COLUMN IF NOT EXISTS "result" jsonb;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "next_attempt_at" timestamp with time zone;
