import type { Logger } from '@arunify/logger';
import type { PostgresDatabase } from '@nervos/database';
import type { MongoDatabase } from '@nervos/database';
import type { AuthContext, AuthenticatedUser, Auth } from '@nervos/auth';
import '@nervos/shared/types/node';
import '@nervos/auth/types/env';

declare module 'fastify' {
  interface FastifyInstance {
    logger: Logger;
    // redis: RedisManager;
    postgres: PostgresDatabase;
    mongodb: MongoDatabase;
    buildGraphQLContext: (req: FastifyRequest, reply: FastifyReply) => Promise<GraphQLContext>;
    auth: Auth.Package;
    request?: {
      headers: Record<string, string>;
      ip: string;
      userAgent?: string;
    };
    token?: string;
  }

  interface FastifyRequest {
    user?: AuthenticatedUser;
    authContext?: AuthContext;
    token?: string;
    requestId: string;
    startTime: number;
  }

  interface FastifyReply {
    sendSuccess<T>(data: T, message?: string): FastifyReply;
    sendError(message: string, code?: string, statusCode?: number): FastifyReply;
    sendValidationError(errors: ValidationError[]): FastifyReply;
  }
}


// Custom error types
export interface ValidationError {
  field: string;
  message: string;
  code?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: ValidationError[];
  meta?: {
    timestamp: string;
    requestId: string;
    version: string;
  };
}

export interface PaginatedResponse<T = unknown> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Auth types
export interface AuthUser extends AuthenticatedUser {
  iat?: number;
  exp?: number;
  iss?: string;
  sub?: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
  companyId?: string;
  sessionId: string;
  iat: number;
  exp: number;
  iss: string;
}

// Plugin configuration types
export interface AuthPluginOptions {
  keycloak: {
    realm: string;
    authServerUrl: string;
    clientId: string;
    clientSecret: string;
  };
  jwt: {
    secret: string;
    expiresIn: string;
    refreshExpiresIn: string;
  };
}

export interface RateLimitOptions {
  max: number;
  timeWindow: string;
  skipOnError?: boolean;
  addHeaders?: {
    'x-ratelimit-limit'?: boolean;
    'x-ratelimit-remaining'?: boolean;
    'x-ratelimit-reset'?: boolean;
  };
}

export interface CorsOptions {
  origin: string[] | boolean;
  credentials: boolean;
  methods?: string[];
  allowedHeaders?: string[];
  exposedHeaders?: string[];
  maxAge?: number;
}

// Database query types
export interface QueryOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
  filters?: Record<string, unknown>;
}

export interface QueryResult<T = unknown> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// Request/Response schemas
export interface CreateUserRequest {
  email: string;
  firstName: string;
  lastName: string;
  companyId?: string;
  roles?: string[];
}

export interface UpdateUserRequest {
  firstName?: string;
  lastName?: string;
  roles?: string[];
  isActive?: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    roles: string[];
    companyId?: string;
  };
  expiresIn: number;
}
