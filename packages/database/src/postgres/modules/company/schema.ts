import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  boolean,
  json,
  pgEnum,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { users } from '../auth/schema';
import { sql } from 'drizzle-orm';
import { RoleType } from '@nervos/shared';

// Enums
export const companyRoleEnum = pgEnum('company_role', [
  RoleType.COMPANY_ADMIN,
   RoleType.SUPER_ADMIN,
   RoleType.VIEWER,
   RoleType.CANDIDATE // --> future use as per talk on 2025-10-07 with Sidhant uncle(AB)
]);

// Companies table
export const companies = pgTable('companies', {
  id: uuid('id').primaryKey().defaultRandom(),

  // Basic information
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).unique(),
  domain: varchar('domain', { length: 255 }),
  website: varchar('website', { length: 500 }),
  industry: varchar('industry', { length: 100 }),
  size: varchar('size', { length: 50 }), // "1-10", "11-50", etc.

  // Business details
  gstn: varchar('gstn', { length: 100 }).unique(),
  panNumber: varchar('pan_number', { length: 100 }).unique(),

  // Configuration
  settings: json('settings'), // Company-specific settings
  branding: json('branding'), // Logo, colors, themes

  // Status
  isActive: boolean('is_active').default(true),

  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
        .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  createdBy: uuid('created_by').references(() => users.id).notNull(),
}, (table) => {
  return {
    domainIdx: index('companies_domain_idx').on(table.domain),
    isActiveIdx: index('companies_is_active_idx').on(table.isActive),
    createdByIdx: index('companies_created_by_idx').on(table.createdBy),
    nameIdx: index('companies_name_idx').on(table.name),
  };
});

// Company-User relationship table
export const companyUsers = pgTable('company_users', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),

  // Role and permissions
  role: companyRoleEnum('role').default(RoleType.VIEWER).notNull(),
  permissions: json('permissions'), // Additional permissions if needed

  // Status
  isActive: boolean('is_active').default(true),

  // Metadata
  joinedAt: timestamp('joined_at').defaultNow().notNull(),
  invitedBy: uuid('invited_by').references(() => users.id),
  acceptedAt: timestamp('accepted_at'),

  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
}, (table) => {
  return {
    companyUserIdx: uniqueIndex('company_users_unique_idx').on(table.companyId, table.userId),
    companyIdx: index('company_users_company_idx').on(table.companyId),
    userIdx: index('company_users_user_idx').on(table.userId),
    roleIdx: index('company_users_role_idx').on(table.role),
    isActiveIdx: index('company_users_is_active_idx').on(table.isActive),
  };
});

// Company addresses table
export const companyAddresses = pgTable('company_addresses', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  // Address details
  type: varchar('type', { length: 50 }).default('headquarters'), // headquarters, branch, etc.
  street: varchar('street', { length: 255 }),
  city: varchar('city', { length: 100 }),
  state: varchar('state', { length: 100 }),
  postalCode: varchar('postal_code', { length: 20 }),
  country: varchar('country', { length: 100 }),

  // Status
  isPrimary: boolean('is_primary').default(false),
  isActive: boolean('is_active').default(true),

  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
}, (table) => {
  return {
    companyIdx: index('company_addresses_company_idx').on(table.companyId),
    isPrimaryIdx: index('company_addresses_is_primary_idx').on(table.companyId, table.isPrimary),
    countryIdx: index('company_addresses_country_idx').on(table.country),
  };
});

// Company invitations for pending user invites
export const companyInvitations = pgTable('company_invitations', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  // Invitation details
  email: varchar('email', { length: 255 }).notNull(),
  role: companyRoleEnum('role').default(RoleType.VIEWER).notNull(),
  token: varchar('token', { length: 255 }).unique().notNull(),

  // Status
  status: varchar('status', { length: 50 }).default('pending'), // pending, accepted, expired, cancelled

  // Metadata
  invitedBy: uuid('invited_by').references(() => users.id).notNull(),
  acceptedBy: uuid('accepted_by').references(() => users.id),

  // Timestamps
  expiresAt: timestamp('expires_at', { withTimezone: true }).default(sql`timezone('Asia/Kolkata', now())`).notNull(),
  acceptedAt: timestamp('accepted_at', { withTimezone: true }).default(sql`timezone('Asia/Kolkata', now())`),
  createdAt: timestamp('created_at', { withTimezone: true }).default(sql`timezone('Asia/Kolkata', now())`).notNull(),
}, (table) => {
  return {
    tokenIdx: uniqueIndex('company_invitations_token_idx').on(table.token),
    companyEmailIdx: index('company_invitations_company_email_idx').on(table.companyId, table.email),
    statusIdx: index('company_invitations_status_idx').on(table.status),
    expiresAtIdx: index('company_invitations_expires_at_idx').on(table.expiresAt),
  };
});

