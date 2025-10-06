import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  decimal,
  json,
  pgEnum,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { CandidateExperienceLevel } from './types';
import { sql } from 'drizzle-orm';

// Enums
export const candidateStatusEnum = pgEnum('candidate_status', [
  'active',
  'inactive',
  'blocked'
]);


export const experienceLevelEnum = pgEnum('experience_level', [
 CandidateExperienceLevel.ENTRY,
  CandidateExperienceLevel.MID,
  CandidateExperienceLevel.SENIOR,
  CandidateExperienceLevel.LEAD,
  CandidateExperienceLevel.PRINCIPAL,
  CandidateExperienceLevel.INTERN,
  CandidateExperienceLevel.JUNIOR,
]);


// Candidates table
export const candidates = pgTable('candidates', {
  id: uuid('id').primaryKey().defaultRandom(),

  // Personal information
  email: varchar('email', { length: 255 }).unique().notNull(),
  firstName: varchar('first_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
  phoneNumber: varchar('phone_number', { length: 20 }),
  dateOfBirth: timestamp('date_of_birth'),

  // Professional information
  currentTitle: varchar('current_title', { length: 255 }),
  currentCompany: varchar('current_company', { length: 255 }),
  experienceLevel: experienceLevelEnum('experience_level'),
  totalExperience: decimal('total_experience', { precision: 3, scale: 1 }), // years

  // Contact preferences
  preferredContactMethod: varchar('preferred_contact_method', { length: 50 }).default('email'),
  timezone: varchar('timezone', { length: 50 }).default('Asia/Kolkata'),
  availability: json('availability'), // Available time slots

  // Documents and links
  resumeUrl: text('resume_url'),
  portfolioUrl: text('portfolio_url'),
  linkedinUrl: text('linkedin_url'),
  githubUrl: text('github_url'),
  personalWebsite: text('personal_website'),

  // Skills and qualifications
  skills: json('skills'),                    // Array of skill objects with proficiency levels
  certifications: json('certifications'),    // Array of certification objects
  languages: json('languages'),              // Array of language objects with proficiency

  // Preferences
  jobPreferences: json('job_preferences'),  // Preferred job types, locations, etc.
  salaryExpectations: json('salary_expectations'), // Min/max salary, currency

  // Status and metadata
  status: candidateStatusEnum('status').default('active'),
  notes: text('notes'), // Internal notes about the candidate
  tags: json('tags'), // Searchable tags

  // Privacy and consent
  consentForDataProcessing: boolean('consent_for_data_processing').default(false),
  consentForMarketing: boolean('consent_for_marketing').default(false),
  dataRetentionUntil: timestamp('data_retention_until'),

  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  lastActiveAt: timestamp('last_active_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
}, (table) => {
  return {
    emailIdx: uniqueIndex('candidates_email_idx').on(table.email),
    nameIdx: index('candidates_name_idx').on(table.firstName, table.lastName),
    statusIdx: index('candidates_status_idx').on(table.status),
    experienceLevelIdx: index('candidates_experience_level_idx').on(table.experienceLevel),
    lastActiveIdx: index('candidates_last_active_idx').on(table.lastActiveAt),
    createdAtIdx: index('candidates_created_at_idx').on(table.createdAt),
  };
});

// Candidate education history
export const candidateEducation = pgTable('candidate_education', {
  id: uuid('id').primaryKey().defaultRandom(),
  candidateId: uuid('candidate_id').references(() => candidates.id, { onDelete: 'cascade' }).notNull(),

  // Education details
  institution: varchar('institution', { length: 255 }).notNull(),
  degree: varchar('degree', { length: 255 }),
  fieldOfStudy: varchar('field_of_study', { length: 255 }),
  grade: varchar('grade', { length: 50 }),

  // Duration
  startDate: timestamp('start_date'),
  endDate: timestamp('end_date'),
  isCurrent: boolean('is_current').default(false),

  // Additional details
  description: text('description'),
  achievements: json('achievements'), // Array of achievement strings

  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
}, (table) => {
  return {
    candidateIdx: index('candidate_education_candidate_idx').on(table.candidateId),
    institutionIdx: index('candidate_education_institution_idx').on(table.institution),
    degreeIdx: index('candidate_education_degree_idx').on(table.degree),
  };
});

// Candidate work experience
export const candidateExperience = pgTable('candidate_experience', {
  id: uuid('id').primaryKey().defaultRandom(),
  candidateId: uuid('candidate_id').references(() => candidates.id, { onDelete: 'cascade' }).notNull(),

  // Job details
  company: varchar('company', { length: 255 }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  employmentType: varchar('employment_type', { length: 50 }), // full-time, part-time, contract, etc.
  location: varchar('location', { length: 255 }),

  // Duration
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date'),
  isCurrent: boolean('is_current').default(false),

  // Job details
  description: text('description'),
  responsibilities: json('responsibilities'), // Array of responsibility strings
  achievements: json('achievements'), // Array of achievement strings
  technologies: json('technologies'), // Array of technologies used

  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
}, (table) => {
  return {
    candidateIdx: index('candidate_experience_candidate_idx').on(table.candidateId),
    companyIdx: index('candidate_experience_company_idx').on(table.company),
    titleIdx: index('candidate_experience_title_idx').on(table.title),
    currentIdx: index('candidate_experience_current_idx').on(table.isCurrent),
  };
});

// Candidate projects/portfolio items
export const candidateProjects = pgTable('candidate_projects', {
  id: uuid('id').primaryKey().defaultRandom(),
  candidateId: uuid('candidate_id').references(() => candidates.id, { onDelete: 'cascade' }).notNull(),

  // Project details
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  url: text('url'),
  repositoryUrl: text('repository_url'),

  // Metadata
  technologies: json('technologies'), // Array of technologies used
  role: varchar('role', { length: 100 }), // Developer, Lead, etc.
  teamSize: varchar('team_size', { length: 50 }),

  // Duration
  startDate: timestamp('start_date'),
  endDate: timestamp('end_date'),

  // Media
  images: json('images'), // Array of image URLs

  // Status
  isPublic: boolean('is_public').default(true),
  isFeatured: boolean('is_featured').default(false),

  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
}, (table) => {
  return {
    candidateIdx: index('candidate_projects_candidate_idx').on(table.candidateId),
    nameIdx: index('candidate_projects_name_idx').on(table.name),
    featuredIdx: index('candidate_projects_featured_idx').on(table.isFeatured),
  };
});

// Candidate references
export const candidateReferences = pgTable('candidate_references', {
  id: uuid('id').primaryKey().defaultRandom(),
  candidateId: uuid('candidate_id').references(() => candidates.id, { onDelete: 'cascade' }).notNull(),

  // Reference details
  name: varchar('name', { length: 255 }).notNull(),
  title: varchar('title', { length: 255 }),
  company: varchar('company', { length: 255 }),
  email: varchar('email', { length: 255 }),
  phoneNumber: varchar('phone_number', { length: 20 }),

  // Relationship
  relationship: varchar('relationship', { length: 100 }), // Manager, Colleague, Client, etc.
  workingPeriod: varchar('working_period', { length: 100 }),

  // Status
  isVerified: boolean('is_verified').default(false),
  canContact: boolean('can_contact').default(true),

  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
}, (table) => {
  return {
    candidateIdx: index('candidate_references_candidate_idx').on(table.candidateId),
    emailIdx: index('candidate_references_email_idx').on(table.email),
    verifiedIdx: index('candidate_references_verified_idx').on(table.isVerified),
  };
});