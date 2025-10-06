export interface JWTConfig {
  issuer: string;
  audience: string
  algorithms: string[];
  clockTolerance: number;
  ignoreExpiration?: boolean | undefined;
  ignoreNotBefore?: boolean | undefined;
  maxAge?: string | number | undefined;
  publicKey?: string | undefined;
  jwksUri?: string | undefined;
  cacheTTL?: number | undefined;
}

export interface JWTEnv {
  JWT_ISSUER: string;
  JWT_AUDIENCE: string;
  JWT_ALGORITHMS: string; // comma-separated list in env (e.g. "RS256,HS256")
  JWT_CLOCK_TOLERANCE: number;
  JWT_IGNORE_EXPIRATION?: boolean;
  JWT_IGNORE_NOT_BEFORE?: boolean;
  JWT_MAX_AGE?: string | number;
  JWT_PUBLIC_KEY?: string;
  JWT_JWKS_URI?: string;
  JWT_CACHE_TTL?: number;
}

export interface JWTPayload {
  // Standard JWT claims
  iss: string;           // Issuer
  sub: string;           // Subject (User ID)
  aud: string | string[]; // Audience
  exp: number;           // Expiration time
  nbf?: number;          // Not before
  iat: number;           // Issued at
  jti?: string;          // JWT ID
  
  // Keycloak specific claims
  typ?: string;                    // Token type
  azp?: string;                   // Authorized party (Client ID)
  session_state?: string;         // Session state
  preferred_username?: string;    // Username
  email?: string;                 // Email
  email_verified?: boolean;       // Email verification status
  name?: string;                  // Full name
  given_name?: string;           // First name
  family_name?: string;          // Last name
  
  // Role and permission claims
  realm_access?: {
    roles: string[];
  };
  resource_access?: Record<string, {
    roles: string[];
  }>;
  
  // Additional claims
  scope?: string;
  client_id?: string;
  username?: string;
  
  // Custom claims (can be extended)
  [key: string]: any;
}

export interface JWTVerifyOptions {
  issuer?: string | string[];
  audience?: string | string[];
  algorithms?: string[];
  clockTolerance?: number;
  ignoreExpiration?: boolean;
  ignoreNotBefore?: boolean;
  maxAge?: string | number;
  complete?: boolean;
}

export interface JWTVerifyResult {
  payload: JWTPayload;
  header: JWTHeader;
  signature: string;
}

export interface JWTHeader {
  typ: string;
  alg: string;
  kid?: string;
  x5t?: string;
  x5c?: string[];
}

export interface JWKSKey {
  kty: string;
  kid: string;
  use?: string;
  key_ops?: string[];
  alg?: string;
  x5u?: string;
  x5c?: string[];
  x5t?: string;
  'x5t#S256'?: string;
  
  // RSA specific
  n?: string;
  e?: string;
  d?: string;
  p?: string;
  q?: string;
  dp?: string;
  dq?: string;
  qi?: string;
  
  // EC specific
  crv?: string;
  x?: string;
  y?: string;
  
  // Symmetric key specific
  k?: string;
}

export interface JWKS {
  keys: JWKSKey[];
}

export interface JWTCacheEntry {
  payload: JWTPayload;
  header: JWTHeader;
  expiresAt: number;
  createdAt: number;
}

export interface JWTRefreshResult {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
  tokenType: string;
}

export interface JWTDecodeOptions {
  complete?: boolean;
  json?: boolean;
}

export interface JWTDecodeResult {
  header: JWTHeader;
  payload: JWTPayload;
  signature?: string;
}

// Token validation results
export interface TokenValidationResult {
  valid: boolean;
  expired?: boolean;
  payload?: JWTPayload;
  error?: string;
  errorCode?: TokenErrorCode;
}

export enum TokenErrorCode {
  INVALID_TOKEN = 'INVALID_TOKEN',
  EXPIRED_TOKEN = 'EXPIRED_TOKEN',
  INVALID_SIGNATURE = 'INVALID_SIGNATURE',
  INVALID_AUDIENCE = 'INVALID_AUDIENCE',
  INVALID_ISSUER = 'INVALID_ISSUER',
  TOKEN_NOT_ACTIVE = 'TOKEN_NOT_ACTIVE',
  MISSING_CLAIMS = 'MISSING_CLAIMS',
  JWKS_ERROR = 'JWKS_ERROR',
}

// JWT Service Health
export interface JWTServiceHealth {
  isHealthy: boolean;
  jwksAvailable?: boolean;
  cacheSize?: number;
  lastJwksUpdate?: Date;
  error?: string;
}

// JWKS Client options
export interface JWKSClientOptions {
  jwksUri: string;
  cache?: boolean;
  cacheMaxEntries?: number;
  cacheMaxAge?: number;
  rateLimit?: boolean;
  jwksRequestsPerMinute?: number;
  timeout?: number;
  strictSsl?: boolean;
  headers?: Record<string, string>;
}