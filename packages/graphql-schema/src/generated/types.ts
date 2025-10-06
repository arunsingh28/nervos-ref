export type Maybe<T> = T | null;
export type InputMaybe<T> = T | null;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = {
  [_ in K]?: never;
};
export type Incremental<T> =
  | T
  | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
  Date: { input: Date; output: Date };
  DateTime: { input: string; output: string };
  JSON: { input: { '[ { key: string } ]': 'any' }; output: { '[ { key: string } ]': 'any' } };
};

export type AuthStatus = {
  __typename?: 'AuthStatus';
  isAuthenticated: Scalars['Boolean']['output'];
  permissions: Array<Scalars['String']['output']>;
  roles: Array<Scalars['String']['output']>;
  user: Maybe<User>;
};

export type AuthTokens = {
  __typename?: 'AuthTokens';
  accessToken: Scalars['String']['output'];
  expiresIn: Scalars['Int']['output'];
  refreshToken: Scalars['String']['output'];
  tokenType: Scalars['String']['output'];
};

export type Availability = {
  __typename?: 'Availability';
  noticePeriodForInterview: Scalars['Int']['output'];
  preferredDays: Array<Scalars['String']['output']>;
  preferredTimes: Array<TimeSlot>;
  timezone: Scalars['String']['output'];
  unavailableDates: Array<Scalars['String']['output']>;
};

export type AvailabilityInput = {
  noticePeriodForInterview: Scalars['Int']['input'];
  preferredDays: Array<Scalars['String']['input']>;
  preferredTimes: Array<TimeSlotInput>;
  timezone: Scalars['String']['input'];
  unavailableDates: Array<Scalars['String']['input']>;
};

export type Candidate = {
  __typename?: 'Candidate';
  availability: Maybe<Availability>;
  createdAt: Scalars['DateTime']['output'];
  currentCompany: Maybe<Scalars['String']['output']>;
  currentTitle: Maybe<Scalars['String']['output']>;
  email: Scalars['String']['output'];
  experienceLevel: Maybe<ExperienceLevel>;
  firstName: Maybe<Scalars['String']['output']>;
  githubUrl: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  jobPreferences: Maybe<JobPreferences>;
  lastActiveAt: Maybe<Scalars['DateTime']['output']>;
  lastName: Maybe<Scalars['String']['output']>;
  linkedinUrl: Maybe<Scalars['String']['output']>;
  phoneNumber: Maybe<Scalars['String']['output']>;
  portfolioUrl: Maybe<Scalars['String']['output']>;
  resumeUrl: Maybe<Scalars['String']['output']>;
  salaryExpectations: Maybe<SalaryExpectations>;
  skills: Array<Skill>;
  status: CandidateStatus;
  totalExperience: Maybe<Scalars['Float']['output']>;
  updatedAt: Scalars['DateTime']['output'];
};

export type CandidateConnection = {
  __typename?: 'CandidateConnection';
  hasNextPage: Scalars['Boolean']['output'];
  hasPreviousPage: Scalars['Boolean']['output'];
  nodes: Array<Candidate>;
  totalCount: Scalars['Int']['output'];
};

export enum CandidateStatus {
  Active = 'ACTIVE',
  Blocked = 'BLOCKED',
  Inactive = 'INACTIVE',
}

export type Company = {
  __typename?: 'Company';
  branding: Maybe<Scalars['JSON']['output']>;
  createdAt: Scalars['DateTime']['output'];
  domain: Maybe<Scalars['String']['output']>;
  email: Maybe<Scalars['String']['output']>;
  gstn: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  industry: Maybe<Scalars['String']['output']>;
  isActive: Scalars['Boolean']['output'];
  memberCount: Scalars['Int']['output'];
  members: Array<CompanyMember>;
  name: Scalars['String']['output'];
  panNumber: Maybe<Scalars['String']['output']>;
  settings: Maybe<Scalars['JSON']['output']>;
  size: Maybe<Scalars['String']['output']>;
  updatedAt: Scalars['DateTime']['output'];
  website: Maybe<Scalars['String']['output']>;
};

export type CompanyConnection = {
  __typename?: 'CompanyConnection';
  hasNextPage: Scalars['Boolean']['output'];
  hasPreviousPage: Scalars['Boolean']['output'];
  nodes: Array<Company>;
  totalCount: Scalars['Int']['output'];
};

export type CompanyMember = {
  __typename?: 'CompanyMember';
  acceptedAt: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['ID']['output'];
  isActive: Scalars['Boolean']['output'];
  joinedAt: Scalars['DateTime']['output'];
  role: CompanyRole;
  user: User;
};

export enum CompanyRole {
  Candidate = 'candidate',
  CompanyAdmin = 'company_admin',
  SuperAdmin = 'super_admin',
  Viewer = 'viewer',
}

export type CreateCandidateInput = {
  availability?: InputMaybe<AvailabilityInput>;
  consentForDataProcessing: Scalars['Boolean']['input'];
  consentForMarketing?: InputMaybe<Scalars['Boolean']['input']>;
  currentCompany?: InputMaybe<Scalars['String']['input']>;
  currentTitle?: InputMaybe<Scalars['String']['input']>;
  email: Scalars['String']['input'];
  experienceLevel?: InputMaybe<ExperienceLevel>;
  firstName?: InputMaybe<Scalars['String']['input']>;
  githubUrl?: InputMaybe<Scalars['String']['input']>;
  jobPreferences?: InputMaybe<JobPreferencesInput>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  linkedinUrl?: InputMaybe<Scalars['String']['input']>;
  phoneNumber?: InputMaybe<Scalars['String']['input']>;
  portfolioUrl?: InputMaybe<Scalars['String']['input']>;
  resumeUrl?: InputMaybe<Scalars['String']['input']>;
  salaryExpectations?: InputMaybe<SalaryExpectationsInput>;
  skills?: InputMaybe<Array<SkillInput>>;
  totalExperience?: InputMaybe<Scalars['Float']['input']>;
};

export type CreateCompanyInput = {
  domain?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  gstn?: InputMaybe<Scalars['String']['input']>;
  industry?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  panNumber?: InputMaybe<Scalars['String']['input']>;
  size?: InputMaybe<Scalars['String']['input']>;
  website?: InputMaybe<Scalars['String']['input']>;
};

export type CreateUserInput = {
  email: Scalars['String']['input'];
  firstName?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  locale?: InputMaybe<Scalars['String']['input']>;
  phoneNumber?: InputMaybe<Scalars['String']['input']>;
  role?: InputMaybe<UserRole>;
  timezone?: InputMaybe<Scalars['String']['input']>;
};

export enum ExperienceLevel {
  Entry = 'ENTRY',
  Junior = 'JUNIOR',
  Lead = 'LEAD',
  Mid = 'MID',
  Principal = 'PRINCIPAL',
  Senior = 'SENIOR',
}

export type HealthStatus = {
  __typename?: 'HealthStatus';
  status: Scalars['String']['output'];
  timestamp: Scalars['String']['output'];
  uptime: Scalars['Float']['output'];
};

export type InviteUserInput = {
  email: Scalars['String']['input'];
  role: CompanyRole;
};

export type JobPreferences = {
  __typename?: 'JobPreferences';
  companySizes: Array<Scalars['String']['output']>;
  immediateStart: Scalars['Boolean']['output'];
  industries: Array<Scalars['String']['output']>;
  jobTypes: Array<Scalars['String']['output']>;
  locations: Array<Scalars['String']['output']>;
  noticePeriod: Scalars['Int']['output'];
  workModes: Array<Scalars['String']['output']>;
};

export type JobPreferencesInput = {
  companySizes: Array<Scalars['String']['input']>;
  immediateStart: Scalars['Boolean']['input'];
  industries: Array<Scalars['String']['input']>;
  jobTypes: Array<Scalars['String']['input']>;
  locations: Array<Scalars['String']['input']>;
  noticePeriod: Scalars['Int']['input'];
  workModes: Array<Scalars['String']['input']>;
};

export type LoginInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
  rememberMe?: InputMaybe<Scalars['Boolean']['input']>;
};

export type LoginResponse = {
  __typename?: 'LoginResponse';
  message: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
  tokens: AuthTokens;
  user: User;
};

export type LogoutResponse = {
  __typename?: 'LogoutResponse';
  message: Scalars['String']['output'];
  success: Scalars['Boolean']['output'];
};

export type Mutation = {
  __typename?: 'Mutation';
  _empty: Maybe<Scalars['String']['output']>;
  acceptCompanyInvitation: CompanyMember;
  confirmPasswordReset: Scalars['Boolean']['output'];
  createCandidate: Candidate;
  createCompany: Company;
  createUser: User;
  inviteUserToCompany: Scalars['Boolean']['output'];
  login: LoginResponse;
  logout: LogoutResponse;
  refreshToken: AuthTokens;
  register: LoginResponse;
  removeUserFromCompany: Scalars['Boolean']['output'];
  requestPasswordReset: Scalars['Boolean']['output'];
  resendEmailVerification: Scalars['Boolean']['output'];
  updateCandidate: Candidate;
  updateCandidateStatus: Candidate;
  updateCompany: Company;
  updateUser: User;
  updateUserStatus: User;
  verifyEmail: Scalars['Boolean']['output'];
};

export type MutationAcceptCompanyInvitationArgs = {
  token: Scalars['String']['input'];
};

export type MutationConfirmPasswordResetArgs = {
  newPassword: Scalars['String']['input'];
  token: Scalars['String']['input'];
};

export type MutationCreateCandidateArgs = {
  input: CreateCandidateInput;
};

export type MutationCreateCompanyArgs = {
  input: CreateCompanyInput;
};

export type MutationCreateUserArgs = {
  input: CreateUserInput;
};

export type MutationInviteUserToCompanyArgs = {
  companyId: Scalars['ID']['input'];
  input: InviteUserInput;
};

export type MutationLoginArgs = {
  input: LoginInput;
};

export type MutationRefreshTokenArgs = {
  input: RefreshTokenInput;
};

export type MutationRegisterArgs = {
  input: RegisterInput;
};

export type MutationRemoveUserFromCompanyArgs = {
  companyId: Scalars['ID']['input'];
  userId: Scalars['ID']['input'];
};

export type MutationRequestPasswordResetArgs = {
  email: Scalars['String']['input'];
};

export type MutationResendEmailVerificationArgs = {
  email: Scalars['String']['input'];
};

export type MutationUpdateCandidateArgs = {
  id: Scalars['ID']['input'];
  input: UpdateCandidateInput;
};

export type MutationUpdateCandidateStatusArgs = {
  id: Scalars['ID']['input'];
  status: CandidateStatus;
};

export type MutationUpdateCompanyArgs = {
  id: Scalars['ID']['input'];
  input: UpdateCompanyInput;
};

export type MutationUpdateUserArgs = {
  id: Scalars['ID']['input'];
  input: UpdateUserInput;
};

export type MutationUpdateUserStatusArgs = {
  id: Scalars['ID']['input'];
  status: UserStatus;
};

export type MutationVerifyEmailArgs = {
  token: Scalars['String']['input'];
};

export enum ProficiencyLevel {
  Advanced = 'ADVANCED',
  Beginner = 'BEGINNER',
  Expert = 'EXPERT',
  Intermediate = 'INTERMEDIATE',
}

export type Query = {
  __typename?: 'Query';
  authStatus: AuthStatus;
  candidate: Maybe<Candidate>;
  candidates: CandidateConnection;
  companies: CompanyConnection;
  company: Maybe<Company>;
  health: HealthStatus;
  me: Maybe<User>;
  myCompanies: Array<Company>;
  user: Maybe<User>;
  users: UserConnection;
};

export type QueryCandidateArgs = {
  id: Scalars['ID']['input'];
};

export type QueryCandidatesArgs = {
  availability?: InputMaybe<Scalars['Boolean']['input']>;
  experienceLevel?: InputMaybe<Array<ExperienceLevel>>;
  keywords?: InputMaybe<Scalars['String']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  location?: InputMaybe<Array<Scalars['String']['input']>>;
  offset?: InputMaybe<Scalars['Int']['input']>;
  skills?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type QueryCompaniesArgs = {
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  offset?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
};

export type QueryCompanyArgs = {
  id: Scalars['ID']['input'];
};

export type QueryUserArgs = {
  id: Scalars['ID']['input'];
};

export type QueryUsersArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  offset?: InputMaybe<Scalars['Int']['input']>;
  role?: InputMaybe<UserRole>;
  search?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<UserStatus>;
};

export type RefreshTokenInput = {
  refreshToken: Scalars['String']['input'];
};

export type RegisterInput = {
  email: Scalars['String']['input'];
  firstName?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  locale?: InputMaybe<Scalars['String']['input']>;
  password: Scalars['String']['input'];
  phoneNumber?: InputMaybe<Scalars['String']['input']>;
  timezone?: InputMaybe<Scalars['String']['input']>;
};

export type SalaryExpectations = {
  __typename?: 'SalaryExpectations';
  currency: Scalars['String']['output'];
  includesBenefits: Scalars['Boolean']['output'];
  maxSalary: Scalars['Float']['output'];
  minSalary: Scalars['Float']['output'];
  negotiable: Scalars['Boolean']['output'];
  salaryType: SalaryType;
};

export type SalaryExpectationsInput = {
  currency: Scalars['String']['input'];
  includesBenefits: Scalars['Boolean']['input'];
  maxSalary: Scalars['Float']['input'];
  minSalary: Scalars['Float']['input'];
  negotiable: Scalars['Boolean']['input'];
  salaryType: SalaryType;
};

export enum SalaryType {
  Annual = 'ANNUAL',
  Hourly = 'HOURLY',
  Monthly = 'MONTHLY',
}

export type Skill = {
  __typename?: 'Skill';
  category: Scalars['String']['output'];
  lastUsed: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  proficiencyLevel: ProficiencyLevel;
  yearsOfExperience: Maybe<Scalars['Int']['output']>;
};

export type SkillInput = {
  category: Scalars['String']['input'];
  lastUsed?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  proficiencyLevel: ProficiencyLevel;
  yearsOfExperience?: InputMaybe<Scalars['Int']['input']>;
};

export type TimeSlot = {
  __typename?: 'TimeSlot';
  end: Scalars['String']['output'];
  start: Scalars['String']['output'];
};

export type TimeSlotInput = {
  end: Scalars['String']['input'];
  start: Scalars['String']['input'];
};

export type UpdateCandidateInput = {
  availability?: InputMaybe<AvailabilityInput>;
  currentCompany?: InputMaybe<Scalars['String']['input']>;
  currentTitle?: InputMaybe<Scalars['String']['input']>;
  experienceLevel?: InputMaybe<ExperienceLevel>;
  firstName?: InputMaybe<Scalars['String']['input']>;
  githubUrl?: InputMaybe<Scalars['String']['input']>;
  jobPreferences?: InputMaybe<JobPreferencesInput>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  linkedinUrl?: InputMaybe<Scalars['String']['input']>;
  phoneNumber?: InputMaybe<Scalars['String']['input']>;
  portfolioUrl?: InputMaybe<Scalars['String']['input']>;
  resumeUrl?: InputMaybe<Scalars['String']['input']>;
  salaryExpectations?: InputMaybe<SalaryExpectationsInput>;
  skills?: InputMaybe<Array<SkillInput>>;
  totalExperience?: InputMaybe<Scalars['Float']['input']>;
};

export type UpdateCompanyInput = {
  domain?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  industry?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  size?: InputMaybe<Scalars['String']['input']>;
  website?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateProfileInput = {
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
  firstName?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  locale?: InputMaybe<Scalars['String']['input']>;
  phoneNumber?: InputMaybe<Scalars['String']['input']>;
  timezone?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateUserInput = {
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
  firstName?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  locale?: InputMaybe<Scalars['String']['input']>;
  phoneNumber?: InputMaybe<Scalars['String']['input']>;
  timezone?: InputMaybe<Scalars['String']['input']>;
};

export type User = {
  __typename?: 'User';
  avatarUrl: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  email: Scalars['String']['output'];
  emailVerifiedAt: Maybe<Scalars['DateTime']['output']>;
  firstName: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  lastLoginAt: Maybe<Scalars['DateTime']['output']>;
  lastName: Maybe<Scalars['String']['output']>;
  locale: Scalars['String']['output'];
  phoneNumber: Maybe<Scalars['String']['output']>;
  role: UserRole;
  status: UserStatus;
  timezone: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type UserConnection = {
  __typename?: 'UserConnection';
  hasNextPage: Scalars['Boolean']['output'];
  hasPreviousPage: Scalars['Boolean']['output'];
  nodes: Array<User>;
  totalCount: Scalars['Int']['output'];
};

export enum UserRole {
  Candidate = 'CANDIDATE',
  CompanyAdmin = 'COMPANY_ADMIN',
  SuperAdmin = 'SUPER_ADMIN',
  Viewer = 'VIEWER',
}

export enum UserStatus {
  Active = 'ACTIVE',
  EmailUnverified = 'EMAIL_UNVERIFIED',
  Inactive = 'INACTIVE',
  PendingVerification = 'PENDING_VERIFICATION',
  Suspended = 'SUSPENDED',
}
