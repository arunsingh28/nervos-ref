DO $$ BEGIN
 CREATE TYPE "user_role" AS ENUM('super_admin,company_admin,viewer,candidate');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "user_status" AS ENUM('active', 'inactive', 'suspended', 'pending_verification', 'email_unverified');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "candidate_status" AS ENUM('active', 'inactive', 'blocked');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "experience_level" AS ENUM('intern,entry,junior,mid,senior,lead,principal');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "company_role" AS ENUM('admin,super_admin,viewer');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "auth_audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"user_email" varchar(255),
	"action" varchar(100) NOT NULL,
	"success" boolean NOT NULL,
	"failure_reason" varchar(255),
	"ip_address" varchar(45),
	"user_agent" text,
	"session_id" varchar(255),
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "email_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token" varchar(255) NOT NULL,
	"email" varchar(255) NOT NULL,
	"expires_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"verified_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata',
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	CONSTRAINT "email_verifications_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "password_resets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token" varchar(255) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata',
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	CONSTRAINT "password_resets_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"session_token" varchar(255) NOT NULL,
	"refresh_token" varchar(255) NOT NULL,
	"user_agent" text,
	"ip_address" varchar(45),
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"expires_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	CONSTRAINT "user_sessions_session_token_unique" UNIQUE("session_token"),
	CONSTRAINT "user_sessions_refresh_token_unique" UNIQUE("refresh_token")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" text,
	"role" "user_role" DEFAULT 'viewer' NOT NULL,
	"status" "user_status" DEFAULT 'email_unverified' NOT NULL,
	"first_name" varchar(100),
	"last_name" varchar(100),
	"phone_number" varchar(20),
	"avatar_url" text,
	"timezone" varchar(50) DEFAULT 'UTC',
	"locale" varchar(10) DEFAULT 'en',
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"last_login_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata',
	"email_verified_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata',
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "candidate_education" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"candidate_id" uuid NOT NULL,
	"institution" varchar(255) NOT NULL,
	"degree" varchar(255),
	"field_of_study" varchar(255),
	"grade" varchar(50),
	"start_date" timestamp,
	"end_date" timestamp,
	"is_current" boolean DEFAULT false,
	"description" text,
	"achievements" json,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "candidate_experience" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"candidate_id" uuid NOT NULL,
	"company" varchar(255) NOT NULL,
	"title" varchar(255) NOT NULL,
	"employment_type" varchar(50),
	"location" varchar(255),
	"start_date" timestamp NOT NULL,
	"end_date" timestamp,
	"is_current" boolean DEFAULT false,
	"description" text,
	"responsibilities" json,
	"achievements" json,
	"technologies" json,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "candidate_projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"candidate_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"url" text,
	"repository_url" text,
	"technologies" json,
	"role" varchar(100),
	"team_size" varchar(50),
	"start_date" timestamp,
	"end_date" timestamp,
	"images" json,
	"is_public" boolean DEFAULT true,
	"is_featured" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "candidate_references" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"candidate_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"title" varchar(255),
	"company" varchar(255),
	"email" varchar(255),
	"phone_number" varchar(20),
	"relationship" varchar(100),
	"working_period" varchar(100),
	"is_verified" boolean DEFAULT false,
	"can_contact" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "candidates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"first_name" varchar(100),
	"last_name" varchar(100),
	"phone_number" varchar(20),
	"date_of_birth" timestamp,
	"current_title" varchar(255),
	"current_company" varchar(255),
	"experience_level" "experience_level",
	"total_experience" numeric(3, 1),
	"preferred_contact_method" varchar(50) DEFAULT 'email',
	"timezone" varchar(50) DEFAULT 'Asia/Kolkata',
	"availability" json,
	"resume_url" text,
	"portfolio_url" text,
	"linkedin_url" text,
	"github_url" text,
	"personal_website" text,
	"skills" json,
	"certifications" json,
	"languages" json,
	"job_preferences" json,
	"salary_expectations" json,
	"status" "candidate_status" DEFAULT 'active',
	"notes" text,
	"tags" json,
	"consent_for_data_processing" boolean DEFAULT false,
	"consent_for_marketing" boolean DEFAULT false,
	"data_retention_until" timestamp,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"last_active_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	CONSTRAINT "candidates_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "companies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"email" varchar(255),
	"domain" varchar(255),
	"website" varchar(500),
	"industry" varchar(100),
	"size" varchar(50),
	"gstn" varchar(100),
	"pan_number" varchar(100),
	"settings" json,
	"branding" json,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"created_by" uuid NOT NULL,
	CONSTRAINT "companies_email_unique" UNIQUE("email"),
	CONSTRAINT "companies_gstn_unique" UNIQUE("gstn"),
	CONSTRAINT "companies_pan_number_unique" UNIQUE("pan_number")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "company_addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"type" varchar(50) DEFAULT 'headquarters',
	"street" varchar(255),
	"city" varchar(100),
	"state" varchar(100),
	"postal_code" varchar(20),
	"country" varchar(100),
	"is_primary" boolean DEFAULT false,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "company_invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"email" varchar(255) NOT NULL,
	"role" "company_role" DEFAULT 'viewer' NOT NULL,
	"token" varchar(255) NOT NULL,
	"status" varchar(50) DEFAULT 'pending',
	"invited_by" uuid NOT NULL,
	"accepted_by" uuid,
	"expires_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"accepted_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata',
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	CONSTRAINT "company_invitations_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "company_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "company_role" DEFAULT 'viewer' NOT NULL,
	"permissions" json,
	"is_active" boolean DEFAULT true,
	"joined_at" timestamp DEFAULT now() NOT NULL,
	"invited_by" uuid,
	"accepted_at" timestamp,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "auth_audit_logs_user_created_at_idx" ON "auth_audit_logs" ("user_id","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "auth_audit_logs_action_created_at_idx" ON "auth_audit_logs" ("action","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "auth_audit_logs_ip_action_idx" ON "auth_audit_logs" ("ip_address","action");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "email_verifications_token_idx" ON "email_verifications" ("token");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "email_verifications_user_idx" ON "email_verifications" ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "email_verifications_expires_at_idx" ON "email_verifications" ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "password_resets_token_idx" ON "password_resets" ("token");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "password_resets_user_idx" ON "password_resets" ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "password_resets_expires_at_idx" ON "password_resets" ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "user_sessions_session_token_idx" ON "user_sessions" ("session_token");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "user_sessions_refresh_token_idx" ON "user_sessions" ("refresh_token");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_sessions_user_active_idx" ON "user_sessions" ("user_id","is_active");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_sessions_expires_at_idx" ON "user_sessions" ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_idx" ON "users" ("email");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "users_status_idx" ON "users" ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "users_role_idx" ON "users" ("role");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "users_created_at_idx" ON "users" ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_education_candidate_idx" ON "candidate_education" ("candidate_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_education_institution_idx" ON "candidate_education" ("institution");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_education_degree_idx" ON "candidate_education" ("degree");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_experience_candidate_idx" ON "candidate_experience" ("candidate_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_experience_company_idx" ON "candidate_experience" ("company");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_experience_title_idx" ON "candidate_experience" ("title");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_experience_current_idx" ON "candidate_experience" ("is_current");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_projects_candidate_idx" ON "candidate_projects" ("candidate_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_projects_name_idx" ON "candidate_projects" ("name");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_projects_featured_idx" ON "candidate_projects" ("is_featured");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_references_candidate_idx" ON "candidate_references" ("candidate_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_references_email_idx" ON "candidate_references" ("email");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_references_verified_idx" ON "candidate_references" ("is_verified");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "candidates_email_idx" ON "candidates" ("email");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidates_name_idx" ON "candidates" ("first_name","last_name");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidates_status_idx" ON "candidates" ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidates_experience_level_idx" ON "candidates" ("experience_level");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidates_last_active_idx" ON "candidates" ("last_active_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidates_created_at_idx" ON "candidates" ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "companies_domain_idx" ON "companies" ("domain");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "companies_is_active_idx" ON "companies" ("is_active");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "companies_created_by_idx" ON "companies" ("created_by");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "companies_name_idx" ON "companies" ("name");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "company_addresses_company_idx" ON "company_addresses" ("company_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "company_addresses_is_primary_idx" ON "company_addresses" ("company_id","is_primary");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "company_addresses_country_idx" ON "company_addresses" ("country");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "company_invitations_token_idx" ON "company_invitations" ("token");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "company_invitations_company_email_idx" ON "company_invitations" ("company_id","email");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "company_invitations_status_idx" ON "company_invitations" ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "company_invitations_expires_at_idx" ON "company_invitations" ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "company_users_unique_idx" ON "company_users" ("company_id","user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "company_users_company_idx" ON "company_users" ("company_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "company_users_user_idx" ON "company_users" ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "company_users_role_idx" ON "company_users" ("role");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "company_users_is_active_idx" ON "company_users" ("is_active");--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "auth_audit_logs" ADD CONSTRAINT "auth_audit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "email_verifications" ADD CONSTRAINT "email_verifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "password_resets" ADD CONSTRAINT "password_resets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "candidate_education" ADD CONSTRAINT "candidate_education_candidate_id_candidates_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "candidate_experience" ADD CONSTRAINT "candidate_experience_candidate_id_candidates_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "candidate_projects" ADD CONSTRAINT "candidate_projects_candidate_id_candidates_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "candidate_references" ADD CONSTRAINT "candidate_references_candidate_id_candidates_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "companies" ADD CONSTRAINT "companies_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "company_addresses" ADD CONSTRAINT "company_addresses_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "company_invitations" ADD CONSTRAINT "company_invitations_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "company_invitations" ADD CONSTRAINT "company_invitations_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "company_invitations" ADD CONSTRAINT "company_invitations_accepted_by_users_id_fk" FOREIGN KEY ("accepted_by") REFERENCES "users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "company_users" ADD CONSTRAINT "company_users_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "company_users" ADD CONSTRAINT "company_users_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "company_users" ADD CONSTRAINT "company_users_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
