import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import type { 
  companies,
  companyUsers,
  companyAddresses,
  companyInvitations
} from './schema.js';
import { RoleType } from '@nervos/shared';

// Company types
export type Company = InferSelectModel<typeof companies>;
export type NewCompany = InferInsertModel<typeof companies>;
export type CompanyUpdate = Partial<Omit<NewCompany, 'id' | 'createdAt' | 'createdBy'>>;

// Company user types
export type CompanyUser = InferSelectModel<typeof companyUsers>;
export type NewCompanyUser = InferInsertModel<typeof companyUsers>;
export type CompanyUserUpdate = Partial<Omit<NewCompanyUser, 'id' | 'companyId' | 'userId' | 'createdAt'>>;

// Company address types
export type CompanyAddress = InferSelectModel<typeof companyAddresses>;
export type NewCompanyAddress = InferInsertModel<typeof companyAddresses>;

// Company invitation types
export type CompanyInvitation = InferSelectModel<typeof companyInvitations>;
export type NewCompanyInvitation = InferInsertModel<typeof companyInvitations>;

// Domain-specific types
export interface CompanyProfile {
  id: string;
  name: string;
  email: string | null;
  domain: string | null;
  website: string | null;
  industry: string | null;
  size: string | null;
  isActive: boolean;
  settings: any;
  branding: any;
  createdAt: Date;
  updatedAt: Date;
}

export interface CompanyMember {
  id: string;
  userId: string;
  userEmail: string;
  userName: string | null;
  role: RoleType;
  isActive: boolean;
  joinedAt: Date;
  acceptedAt: Date | null;
}

export interface CompanySettings {
  timezone: string;
  dateFormat: string;
  currency: string;
  emailNotifications: boolean;
  allowCandidateRescheduling: boolean;
  defaultInterviewDuration: number;
  autoScheduling: boolean;
  requireEmailVerification: boolean;
}

export interface CompanyBranding {
  logo: string | null;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  customCss: string | null;
}

export interface CreateCompanyData {
  name: string;
  email?: string;
  domain?: string;
  website?: string;
  industry?: string;
  size?: string;
  gstn?: string;
  panNumber?: string;
  settings?: CompanySettings;
  branding?: CompanyBranding;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
}

export interface InviteUserData {
  email: string;
  role: RoleType;
  companyId: string;
  invitedBy: string;
}

export interface CompanyStats {
  totalEmployees: number;
  activeJobs: number;
  totalInterviews: number;
  completedInterviews: number;
  pendingInvitations: number;
}