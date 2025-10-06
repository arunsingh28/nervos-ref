import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import type { 
  candidates,
  candidateEducation,
  candidateExperience,
  candidateProjects,
  candidateReferences
} from './schema';

// Candidate types
export type Candidate = InferSelectModel<typeof candidates>;
export type NewCandidate = InferInsertModel<typeof candidates>;
export type CandidateUpdate = Partial<Omit<NewCandidate, 'id' | 'createdAt'>>;

// Education types
export type CandidateEducation = InferSelectModel<typeof candidateEducation>;
export type NewCandidateEducation = InferInsertModel<typeof candidateEducation>;

// Experience types
export type CandidateExperience = InferSelectModel<typeof candidateExperience>;
export type NewCandidateExperience = InferInsertModel<typeof candidateExperience>;

// Project types
export type CandidateProject = InferSelectModel<typeof candidateProjects>;
export type NewCandidateProject = InferInsertModel<typeof candidateProjects>;

// Reference types
export type CandidateReference = InferSelectModel<typeof candidateReferences>;
export type NewCandidateReference = InferInsertModel<typeof candidateReferences>;

export const CandidateExperienceLevel = {
  INTERN: 'intern',
  ENTRY : 'entry',
  JUNIOR : 'junior',
  MID : 'mid',
  SENIOR : 'senior',
  LEAD : 'lead',
  PRINCIPAL : 'principal'
} as const

export type CandidateExperienceLevel =
  typeof CandidateExperienceLevel[keyof typeof CandidateExperienceLevel];

// Domain-specific types
export interface CandidateProfile {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  currentTitle: string | null;
  currentCompany: string | null;
  experienceLevel: CandidateExperienceLevel
  totalExperience: string | null;
  resumeUrl: string | null;
  portfolioUrl: string | null;
  linkedinUrl: string | null;
  status: 'active' | 'inactive' | 'blocked';
  skills: Skill[];
  jobPreferences: JobPreferences | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Skill {
  name: string;
  category: string;
  proficiencyLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  yearsOfExperience?: number;
  lastUsed?: string;
}

export interface Certification {
  name: string;
  issuer: string;
  issueDate: string;
  expiryDate?: string;
  credentialId?: string;
  credentialUrl?: string;
}

export interface Language {
  name: string;
  proficiency: 'basic' | 'conversational' | 'fluent' | 'native';
  canRead: boolean;
  canWrite: boolean;
  canSpeak: boolean;
}

export interface JobPreferences {
  jobTypes: string[]; // full-time, part-time, contract, freelance
  workModes: string[]; // remote, hybrid, onsite
  industries: string[];
  locations: string[];
  companySizes: string[]; // startup, small, medium, large, enterprise
  noticePeriod: number; // in days
  immediateStart: boolean;
}

export interface SalaryExpectations {
  currency: string;
  minSalary: number;
  maxSalary: number;
  negotiable: boolean;
  includesBenefits: boolean;
  salaryType: 'annual' | 'monthly' | 'hourly';
}

export interface Availability {
  timezone: string;
  preferredDays: string[]; // monday, tuesday, etc.
  preferredTimes: Array<{
    start: string; // HH:mm format
    end: string;
  }>;
  unavailableDates: string[]; // ISO date strings
  noticePeriodForInterview: number; // hours
}

export interface CandidateSearchFilters {
  skills?: string[];
  experienceLevel?: string[];
  location?: string[];
  availability?: boolean;
  salaryRange?: {
    min: number;
    max: number;
    currency: string;
  };
  keywords?: string;
  jobTypes?: string[];
  workModes?: string[];
}

export interface CandidateCreateData {
  email: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  currentTitle?: string;
  currentCompany?: string;
  experienceLevel?: CandidateExperienceLevel;
  totalExperience?: number;
  skills?: Skill[];
  resumeUrl?: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  jobPreferences?: JobPreferences;
  salaryExpectations?: SalaryExpectations;
  availability?: Availability;
  consentForDataProcessing: boolean;
  consentForMarketing?: boolean;
}

export interface CandidateStats {
  totalCandidates: number;
  activeCandidates: number;
  newCandidatesThisMonth: number;
  candidatesByExperienceLevel: Record<string, number>;
  topSkills: Array<{ skill: string; count: number }>;
  candidatesByLocation: Record<string, number>;
}