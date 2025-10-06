import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import type { Logger } from '@arunify/logger';
import {
  RoleType,
  toRoleTypes,
  keycloakToRole,
  ROLE_HIERARCHY,
} from '@nervos/shared';
import {
  JWTConfig,
  JWTPayload,
  TokenValidationResult,
  TokenErrorCode,
  AuthenticatedUser,
  Permission,
  TokenError,
  AuthenticationError,
  ServiceUnavailableError,
} from '../types';

export class JWTService {
  private jwksClientInstance?: jwksClient.JwksClient;

  constructor(
    private config: JWTConfig,
    private logger: Logger
  ) {
    this.initializeJwksClient();
  }

  /**
   * Initialize JWKS client for dynamic key retrieval
   */
  private initializeJwksClient(): void {
    if (this.config.jwksUri) {
      this.jwksClientInstance = jwksClient({
        jwksUri: this.config.jwksUri,
        cache: true,
        cacheMaxEntries: 5,
        cacheMaxAge: this.config.cacheTTL || 600000,
        rateLimit: true,
        jwksRequestsPerMinute: 10,
        timeout: 30000,
      });
    }
  }

  /**
   * Verify JWT token
   */
  async verifyToken(token: string): Promise<AuthenticatedUser> {
    try {
      this.logger.debug('Verifying JWT token');

      const key = await this.getVerificationKey(token);

      const decoded = jwt.verify(token, key, {
        issuer: this.config.issuer,
        audience: this.config.audience,
        algorithms: this.config.algorithms as jwt.Algorithm[],
        clockTolerance: this.config.clockTolerance || 30,
        ignoreExpiration: this.config.ignoreExpiration || false,
        ignoreNotBefore: this.config.ignoreNotBefore || false,
        maxAge: this.config.maxAge,
      }) as JWTPayload;

      const user = this.mapJWTPayloadToUser(decoded);

      this.logger.debug('JWT token verified successfully', {
        userId: user.id,
        username: user.username,
        roles: user.roles,
      });

      return user;
    } catch (error) {
      this.logger.error('JWT verification failed', error as Error);
      
      if (error instanceof jwt.TokenExpiredError) {
        throw new TokenError('Token has expired', { errorCode: TokenErrorCode.EXPIRED_TOKEN });
      }
      
      if (error instanceof jwt.JsonWebTokenError) {
        throw new TokenError('Invalid token', { errorCode: TokenErrorCode.INVALID_TOKEN });
      }
      
      if (error instanceof jwt.NotBeforeError) {
        throw new TokenError('Token not active yet', { errorCode: TokenErrorCode.TOKEN_NOT_ACTIVE });
      }

      throw new AuthenticationError('Token verification failed', error);
    }
  }

  /**
   * Validate token without throwing errors
   */
  async validateToken(token: string): Promise<TokenValidationResult> {
    try {
      const user = await this.verifyToken(token);
      return {
        valid: true,
        payload: this.mapUserToJWTPayload(user),
      };
    } catch (error) {
      const err = error as TokenError;
      return {
        valid: false,
        error: err.message,
        errorCode: err.details?.errorCode || TokenErrorCode.INVALID_TOKEN,
        expired: err.details?.errorCode === TokenErrorCode.EXPIRED_TOKEN,
      };
    }
  }

  /**
   * Decode token without verification
   */
  decodeToken(token: string): JWTPayload | null {
    try {
      const decoded = jwt.decode(token, { complete: false }) as JWTPayload;
      return decoded;
    } catch (error) {
      this.logger.error('Token decode failed', error as Error);
      return null;
    }
  }

  /**
   * Get verification key (either static or from JWKS)
   */
  private async getVerificationKey(token: string): Promise<string> {
    if (this.config.publicKey) {
      return this.config.publicKey;
    }

    if (!this.jwksClientInstance) {
      throw new ServiceUnavailableError('No verification key available');
    }

    const decoded = jwt.decode(token, { complete: true });
    if (!decoded?.header?.kid) {
      throw new TokenError('Token missing key ID', { errorCode: TokenErrorCode.INVALID_TOKEN });
    }

    try {
      const key = await this.jwksClientInstance.getSigningKey(decoded.header.kid);
      return key.getPublicKey();
    } catch (error) {
      this.logger.error('Failed to get signing key', error as Error, {
        kid: decoded.header.kid,
      });
      throw new TokenError('Failed to get verification key', { errorCode: TokenErrorCode.JWKS_ERROR });
    }
  }

  /**
   * Map JWT payload to AuthenticatedUser
   * NOW USES CENTRALIZED ROLE MAPPING
   */
  private mapJWTPayloadToUser(payload: JWTPayload): AuthenticatedUser {
    // Extract roles from Keycloak structure
    const realmRoles = payload.realm_access?.roles || [];
    const clientRoles = payload.resource_access ? 
      Object.values(payload.resource_access).flatMap(client => client.roles) : [];
    
    const allKeycloakRoles = [...realmRoles, ...clientRoles];

    // Use centralized mapper to convert Keycloak roles to RoleType
    const mappedRoles = toRoleTypes(allKeycloakRoles, 'keycloak');

    // Ensure at least one role
    if (mappedRoles.length === 0) {
      mappedRoles.push(RoleType.VIEWER);
    }

    // Extract permissions
    const permissions = this.extractPermissionsFromToken(payload, mappedRoles);

    return {
      id: payload.sub || '',
      username: payload.preferred_username || payload.username || payload.email || '',
      email: payload.email || '',
      firstName: payload.given_name || '',
      lastName: payload.family_name || '',
      fullName: payload.name || '',
      roles: mappedRoles,
      permissions,
      companyId: payload['company_id'] || payload["organization_id"],
      attributes: {
        sessionState: payload.session_state,
        clientId: payload.azp || payload.client_id,
        scope: payload.scope,
      },
      lastLoginAt: payload.iat ? new Date(payload.iat * 1000) : new Date(0),
      sessionId: payload.session_state ?? '',
    };
  }

  /**
   * Extract permissions from JWT token
   * NOW USES ROLE HIERARCHY FROM CENTRALIZED CONSTANTS
   */
  private extractPermissionsFromToken(payload: JWTPayload, roles: RoleType[]): Permission[] {
    const permissions: Permission[] = [];

    // Method 1: From custom claims
    if (payload["permissions"] && Array.isArray(payload["permissions"])) {
      permissions.push(...payload["permissions"].map((perm: any) => ({
        id: perm.id || `${perm.resource}:${perm.action}`,
        resource: perm.resource,
        action: perm.action,
        scope: perm.scope,
      })));
    }

    // Method 2: Derive from roles using centralized hierarchy
    const rolePermissions = this.getRoleBasedPermissions(roles);
    permissions.push(...rolePermissions);

    return permissions;
  }

  /**
   * Get basic permissions based on roles
   * NOW USES CENTRALIZED ROLE HIERARCHY
   */
  private getRoleBasedPermissions(roles: RoleType[]): Permission[] {
    const permissions: Permission[] = [];

    // Get highest role level
    const maxRoleLevel = Math.max(...roles.map(role => ROLE_HIERARCHY[role]));

    // Super admin gets all permissions
    if (roles.includes(RoleType.SUPER_ADMIN)) {
      permissions.push({
        id: 'system:*',
        resource: 'system',
        action: '*',
      });
      return permissions;
    }

    // Company admin permissions
    if (roles.includes(RoleType.COMPANY_ADMIN)) {
      permissions.push(
        { id: 'company:read', resource: 'company', action: 'read' },
        { id: 'company:update', resource: 'company', action: 'update' },
        { id: 'user:*', resource: 'user', action: '*' },
        { id: 'interview:*', resource: 'interview', action: '*' },
        { id: 'candidate:*', resource: 'candidate', action: '*' },
        { id: 'analytics:read', resource: 'analytics', action: 'read' }
      );
    }

    // Viewer permissions
    if (roles.includes(RoleType.VIEWER)) {
      permissions.push(
        { id: 'company:read', resource: 'company', action: 'read' },
        { id: 'user:read', resource: 'user', action: 'read' },
        { id: 'interview:read', resource: 'interview', action: 'read' },
        { id: 'candidate:read', resource: 'candidate', action: 'read' }
      );
    }

    // Candidate permissions
    if (roles.includes(RoleType.CANDIDATE)) {
      permissions.push(
        { id: 'profile:read', resource: 'profile', action: 'read' },
        { id: 'profile:update', resource: 'profile', action: 'update' },
        { id: 'application:read', resource: 'application', action: 'read' }
      );
    }

    return permissions;
  }

  /**
   * Map AuthenticatedUser back to JWT payload
   */
  private mapUserToJWTPayload(user: AuthenticatedUser): JWTPayload {
    return {
      sub: user.id,
      iss: this.config.issuer,
      aud: this.config.audience,
      exp: Math.floor(Date.now() / 1000) + 3600,
      iat: Math.floor(Date.now() / 1000),
      preferred_username: user.username || '',
      email: user.email || '',
      given_name: user.firstName || '',
      family_name: user.lastName || '',
      name: user.fullName || '',
      realm_access: {
        roles: user.roles,
      },
      session_state: user.sessionId ?? '',
      azp: user.attributes?.["clientId"],
      scope: user.attributes?.["scope"],
      company_id: user.companyId,
    };
  }

  /**
   * Health check
   */
  async isHealthy(): Promise<boolean> {
    try {
      if (this.jwksClientInstance && this.config.jwksUri) {
        const testToken = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiIsImtpZCI6InRlc3QifQ.eyJzdWIiOiJ0ZXN0In0.test';
        try {
          jwt.decode(testToken, { complete: true });
        } catch {
          // Expected to fail
        }
      }
      return true;
    } catch (error) {
      this.logger.error('JWT service health check failed', error as Error);
      return false;
    }
  }
}

export function createJWTService(config: JWTConfig, logger: Logger): JWTService {
  return new JWTService(config, logger);
}