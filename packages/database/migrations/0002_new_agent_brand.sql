ALTER TYPE "user_role" ADD VALUE 'company_admin';--> statement-breakpoint
ALTER TYPE "user_role" ADD VALUE 'super_admin';--> statement-breakpoint
ALTER TYPE "user_role" ADD VALUE 'viewer';--> statement-breakpoint
ALTER TYPE "user_role" ADD VALUE 'candidate';--> statement-breakpoint
ALTER TYPE "experience_level" ADD VALUE 'entry';--> statement-breakpoint
ALTER TYPE "experience_level" ADD VALUE 'mid';--> statement-breakpoint
ALTER TYPE "experience_level" ADD VALUE 'senior';--> statement-breakpoint
ALTER TYPE "experience_level" ADD VALUE 'lead';--> statement-breakpoint
ALTER TYPE "experience_level" ADD VALUE 'principal';--> statement-breakpoint
ALTER TYPE "experience_level" ADD VALUE 'intern';--> statement-breakpoint
ALTER TYPE "experience_level" ADD VALUE 'junior';--> statement-breakpoint
ALTER TYPE "company_role" ADD VALUE 'company_admin';--> statement-breakpoint
ALTER TYPE "company_role" ADD VALUE 'super_admin';--> statement-breakpoint
ALTER TYPE "company_role" ADD VALUE 'viewer';--> statement-breakpoint
ALTER TYPE "company_role" ADD VALUE 'candidate';--> statement-breakpoint
ALTER TABLE "user_sessions" ALTER COLUMN "session_token" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "user_sessions" ALTER COLUMN "refresh_token" SET DATA TYPE varchar;