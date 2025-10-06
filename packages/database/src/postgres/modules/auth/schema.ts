import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  pgEnum,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { RoleType } from './types';
import { sql } from 'drizzle-orm';

// Enums
export const userRoleEnum = pgEnum('user_role', [
  RoleType.COMPANY_ADMIN,
  RoleType.SUPER_ADMIN,
  RoleType.VIEWER,
  RoleType.CANDIDATE // --> future use as per talk on 2025-10-07 with Sidhant uncle(AB)
]);

export const userStatusEnum = pgEnum('user_status', [
  'active',
  'inactive',
  'suspended',
  'pending_verification',
  'email_unverified'
]);

// Users table
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).unique().notNull(),
  passwordHash: text('password_hash'),
  role: userRoleEnum('role').default(RoleType.VIEWER).notNull(),
  status: userStatusEnum('status').default('email_unverified').notNull(),

  // Profile information
  firstName: varchar('first_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
  phoneNumber: varchar('phone_number', { length: 20 }),
  avatarUrl: text('avatar_url'),
  timezone: varchar('timezone', { length: 50 }).default('UTC'),
  locale: varchar('locale', { length: 10 }).default('en'),

  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
}, (table) => {
  return {
    emailIdx: uniqueIndex('users_email_idx').on(table.email),
    statusIdx: index('users_status_idx').on(table.status),
    roleIdx: index('users_role_idx').on(table.role),
    createdAtIdx: index('users_created_at_idx').on(table.createdAt),
  };
});

// User sessions table for JWT refresh tokens and session management
export const userSessions = pgTable('user_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),

  // Token information
  sessionToken: varchar('session_token').unique().notNull(),
  refreshToken: varchar('refresh_token').unique().notNull(),

  // Session metadata
  userAgent: text('user_agent'),
  ipAddress: varchar('ip_address', { length: 45 }), // IPv6 support
  isActive: boolean('is_active').default(true),

  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true })
    .default(sql`timezone('Asia/Kolkata', now())`)
    .notNull(),
}, (table) => {
  return {
    sessionTokenIdx: uniqueIndex('user_sessions_session_token_idx').on(table.sessionToken),
    refreshTokenIdx: uniqueIndex('user_sessions_refresh_token_idx').on(table.refreshToken),
    userActiveIdx: index('user_sessions_user_active_idx').on(table.userId, table.isActive),
    expiresAtIdx: index('user_sessions_expires_at_idx').on(table.expiresAt),
  };
});

// Password reset tokens
export const passwordResets = pgTable('password_resets', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  token: varchar('token', { length: 255 }).unique().notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }).default(sql`timezone('Asia/Kolkata', now())`),
  createdAt: timestamp('created_at', { withTimezone: true }).default(sql`timezone('Asia/Kolkata', now())`).notNull(),
}, (table) => {
  return {
    tokenIdx: uniqueIndex('password_resets_token_idx').on(table.token),
    userIdx: index('password_resets_user_idx').on(table.userId),
    expiresAtIdx: index('password_resets_expires_at_idx').on(table.expiresAt),
  };
});

// Email verification tokens
export const emailVerifications = pgTable('email_verifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  token: varchar('token', { length: 255 }).unique().notNull(),
  email: varchar('email', { length: 255 }).notNull(), // In case user changes email
  expiresAt: timestamp('expires_at', { withTimezone: true }).default(sql`timezone('Asia/Kolkata', now())`).notNull(),
  verifiedAt: timestamp('verified_at', { withTimezone: true }).default(sql`timezone('Asia/Kolkata', now())`),
  createdAt: timestamp('created_at', { withTimezone: true }).default(sql`timezone('Asia/Kolkata', now())`).notNull(),
}, (table) => {
  return {
    tokenIdx: uniqueIndex('email_verifications_token_idx').on(table.token),
    userIdx: index('email_verifications_user_idx').on(table.userId),
    expiresAtIdx: index('email_verifications_expires_at_idx').on(table.expiresAt),
  };
});

// Audit log for auth events
export const authAuditLogs = pgTable('auth_audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),

  // User information
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  userEmail: varchar('user_email', { length: 255 }),

  // Event information
  action: varchar('action', { length: 100 }).notNull(), // login, logout, password_change, etc.
  success: boolean('success').notNull(),
  failureReason: varchar('failure_reason', { length: 255 }),

  // Context
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  sessionId: varchar('session_id', { length: 255 }),

  // Timestamp
  createdAt: timestamp('created_at', { withTimezone: true }).default(sql`timezone('Asia/Kolkata', now())`).notNull(),
}, (table) => {
  return {
    userCreatedAtIdx: index('auth_audit_logs_user_created_at_idx').on(table.userId, table.createdAt),
    actionCreatedAtIdx: index('auth_audit_logs_action_created_at_idx').on(table.action, table.createdAt),
    ipActionIdx: index('auth_audit_logs_ip_action_idx').on(table.ipAddress, table.action),
  };
});
