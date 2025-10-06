import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import type { 
  users, 
  userSessions, 
  passwordResets, 
  emailVerifications, 
  authAuditLogs 
} from './schema';

// User types
export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;
export type UserUpdate = Partial<Omit<NewUser, 'id' | 'createdAt'>>;

// Session types
export type UserSession = InferSelectModel<typeof userSessions>;
export type NewUserSession = InferInsertModel<typeof userSessions>;

// Password reset types
export type PasswordReset = InferSelectModel<typeof passwordResets>;
export type NewPasswordReset = InferInsertModel<typeof passwordResets>;

// Email verification types
export type EmailVerification = InferSelectModel<typeof emailVerifications>;
export type NewEmailVerification = InferInsertModel<typeof emailVerifications>;

// Audit log types
export type AuthAuditLog = InferSelectModel<typeof authAuditLogs>;
export type NewAuthAuditLog = InferInsertModel<typeof authAuditLogs>;

export enum RoleType {
  SUPER_ADMIN = 'super_admin',
  COMPANY_ADMIN = 'company_admin',
  VIEWER = 'viewer',
  CANDIDATE = 'candidate', // --> future use as per talk on 2025-10-07 with Sidhant uncle(AB)
}

// Domain-specific types
export interface UserProfile {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  avatarUrl: string | null;
  role: RoleType
  status: 'active' | 'inactive' | 'suspended' | 'pending_verification' | 'email_unverified';
  timezone: string;
  locale: string;
  emailVerifiedAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  sessionToken: string;
  expiresAt: Date;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  timezone?: string;
  locale?: string;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetConfirm {
  token: string;
  newPassword: string;
}

export interface EmailVerificationRequest {
  token: string;
}
