-- flux-pm v2 阶段 5A-1 迁移：项目自动推进运行状态、需求队列、验收反馈、验收人、评论、通知、想法分流表
-- 由 drizzle-kit generate 生成结构（meta/0004_snapshot.json 为结构快照），手工改为可重复执行：
-- 只新增列/表/索引，不删除或修改已有表与数据。
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "run_state" varchar(20) DEFAULT 'planning' NOT NULL;
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "auto_paused" boolean DEFAULT false NOT NULL;
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "waiting_module_id" uuid;
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "waiting_task_id" uuid;
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "run_error" text;
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "run_updated_at" timestamp with time zone;
ALTER TABLE "requirements" ADD COLUMN IF NOT EXISTS "queue_order" integer DEFAULT 0 NOT NULL;
ALTER TABLE "requirements" ADD COLUMN IF NOT EXISTS "review_feedback" text;
ALTER TABLE "tasks" ADD COLUMN IF NOT EXISTS "review_feedback" text;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_reviewers" (
	"project_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"added_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_reviewers_project_id_user_id_pk" PRIMARY KEY("project_id","user_id"),
	CONSTRAINT "project_reviewers_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "project_reviewers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "project_reviewers_added_by_users_id_fk" FOREIGN KEY ("added_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"entity_type" varchar(20) NOT NULL,
	"entity_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"body" text NOT NULL,
	"mentions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "comments_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "comments_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"project_id" uuid,
	"type" varchar(40) NOT NULL,
	"title" varchar(200) NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"link" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "notifications_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "idea_triages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"idea_id" uuid NOT NULL,
	"requirement_id" uuid,
	"classification" varchar(20) NOT NULL,
	"reason" text DEFAULT '' NOT NULL,
	"suggestion" text DEFAULT '' NOT NULL,
	"conflicts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"decision" varchar(30),
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "idea_triages_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "idea_triages_idea_id_ideas_id_fk" FOREIGN KEY ("idea_id") REFERENCES "public"."ideas"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "idea_triages_requirement_id_requirements_id_fk" FOREIGN KEY ("requirement_id") REFERENCES "public"."requirements"("id") ON DELETE set null ON UPDATE no action,
	CONSTRAINT "idea_triages_decided_by_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "project_reviewers_user_id_idx" ON "project_reviewers" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "comments_project_entity_created_idx" ON "comments" USING btree ("project_id","entity_type","entity_id","created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "comments_author_id_idx" ON "comments" USING btree ("author_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "notifications_user_read_created_idx" ON "notifications" USING btree ("user_id","read_at","created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "notifications_project_id_idx" ON "notifications" USING btree ("project_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idea_triages_project_id_idx" ON "idea_triages" USING btree ("project_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idea_triages_status_idx" ON "idea_triages" USING btree ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idea_triages_idea_id_idx" ON "idea_triages" USING btree ("idea_id");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "idea_triages_requirement_id_unique" ON "idea_triages" USING btree ("requirement_id");
