import { FastifyInstance, FastifyRequest } from "fastify";
import { logger } from "@arunify/logger"
import fp from "fastify-plugin";
import { createAuthPackage } from '@nervos/auth';
import { AuthRepository } from '@nervos/database';
import { 
  isOperationWhitelisted, 
  parseGraphQLOperation, 
  getWhitelistForEnvironment,
  WhitelistUtils,
  type WhitelistConfig
} from '../utils/auth-whitelist.js';

export interface AuthPluginOptions {
  whitelist?: WhitelistConfig;
  skipAuthForOptions?: boolean;
  skipAuthForHealth?: boolean;
}

async function authPlugin(fastify: FastifyInstance, options: AuthPluginOptions = {}) {
  const log = logger.child({ component: 'AuthPlugin' });

  try {
    // Initialize auth package
    const authPackage = createAuthPackage({ logger });
    await authPackage.initialize();

    // Get whitelist configuration
    const whitelist = options.whitelist || getWhitelistForEnvironment();
    
    // Validate whitelist
    const validation = WhitelistUtils.validate(whitelist);
    if (!validation.valid) {
      throw new Error(`Invalid whitelist configuration: ${validation.errors.join(', ')}`);
    }

    // Log whitelist configuration
    WhitelistUtils.logConfig(whitelist, log);

    // Create auth repository
    const authRepository = new AuthRepository(
      fastify.postgres,
      logger.child({ component: 'AuthRepository' })
    );

    // Decorate fastify instance
    fastify.decorate('auth', authPackage);
    fastify.decorate('authRepository', authRepository);

    // Auth hook with whitelist support
    fastify.addHook('onRequest', async (request, reply) => {
      const startTime = Date.now();

      // Skip auth for OPTIONS requests (CORS preflight)
      if (options.skipAuthForOptions && request.method === 'OPTIONS') {
        return;
      }

      // Skip auth for health check endpoints
      if (options.skipAuthForHealth && request.url.startsWith('/health')) {
        return;
      }

      // Skip auth for non-GraphQL requests (if needed)
      if (!request.url.startsWith('/graphql')) {
        return;
      }

      try {
        // For GraphQL requests, we need to check if the operation is whitelisted
        let skipAuth = false;

        // Check if this is a GraphQL request with query
        if (request.method === 'POST' && request.body) {
          const body = request.body as any;
          
          if (body.query) {
            // Parse the GraphQL operation
            const operationInfo = parseGraphQLOperation(body.query);
            const operationName = body.operationName || operationInfo.operationName;

            // Check if any field in the operation is whitelisted
            if (operationInfo.operationType) {
              skipAuth = operationInfo.fieldNames.some(fieldName =>
                isOperationWhitelisted(
                  operationName,
                  operationInfo.operationType!,
                  fieldName,
                  whitelist
                )
              );

              // Log the operation check
              log.debug('GraphQL operation auth check', {
                operationType: operationInfo.operationType,
                operationName,
                fieldNames: operationInfo.fieldNames,
                skipAuth,
                requestId: request.id,
              });
            }
          }
        }

        // Skip authentication if whitelisted
        if (skipAuth) {
          log.debug('Skipping auth for whitelisted operation', {
            requestId: request.id,
            url: request.url,
          });
          return;
        }

        // Perform authentication
        const token = extractTokenFromRequest(request)

        if (token) {
          // Verify token and get user
          const user = await authPackage.jwt.verifyToken(token);


          // Attach to request
          request.token = token;
          request.user = user;
          request.authContext = {
            userId: user.id,
            username: user.username,
            email: user.email ?? '',
            roles: user.roles,
            permissions: user.permissions,
            companyId: typeof user.companyId === 'boolean' ? user.companyId : undefined,
            sessionId: user.sessionId ?? '',
            clientId: user.attributes?.["clientId"],
            ipAddress: request.ip,
            userAgent: request.headers['user-agent'] ?? '',
            requestId: request.id,
            timestamp: new Date(),
          };

          log.debug('User authenticated', {
            userId: user.id,
            username: user.username,
            roles: user.roles,
            requestId: request.id,
            duration: Date.now() - startTime,
          });
        } else {
          // No token provided - this will be handled at the resolver level
          // for operations that require authentication
          log.debug('No auth token provided', {
            requestId: request.id,
            url: request.url,
          });
        }
      } catch (error) {
        // Log authentication error but don't fail the request
        // Individual routes/resolvers can decide if auth is required
        log.warn('Authentication failed', {
          error: error instanceof Error ? error.message : String(error),
          requestId: request.id,
          url: request.url,
          duration: Date.now() - startTime,
        });

        // For GraphQL, we let the resolver handle auth failures
        // For REST, you might want to return 401 here
      }
    });

    // Auth status endpoint
    fastify.get('/auth/status', async (request, reply) => {
      try {
        const health = await authPackage.healthCheck();
        return reply.send({
          status: health.status,
          services: health.services,
          whitelist: {
            queries: whitelist.queries.length,
            mutations: whitelist.mutations.length,
          },
          authenticated: !!request.user,
          user: request.user ? {
            id: request.user.id,
            username: request.user.username,
            roles: request.user.roles,
          } : null,
        });
      } catch (error) {
        log.error('Auth status check failed', error as Error);
        return reply.code(503).send({
          status: 'error',
          error: error instanceof Error ? error.message : String(error)
        });
      }
    });

    // Whitelist management endpoints (development only)
    if (process.env.NODE_ENV === 'development') {
      fastify.get('/auth/whitelist', async (request, reply) => {
        return reply.send({
          whitelist,
          environment: process.env.NODE_ENV,
        });
      });

      fastify.post('/auth/whitelist/reload', async (request, reply) => {
        // Reload whitelist configuration
        const newWhitelist = getWhitelistForEnvironment();
        WhitelistUtils.logConfig(newWhitelist, log);
        
        return reply.send({
          message: 'Whitelist reloaded',
          whitelist: newWhitelist,
        });
      });
    }

    log.info('Auth plugin registered successfully', {
      whitelistedQueries: whitelist.queries.length,
      whitelistedMutations: whitelist.mutations.length,
    });
  } catch (error) {
    log.error('Failed to register auth plugin', error as Error);
    throw error;
  }
}

/**
 * Extract token from request
 */
function extractTokenFromRequest(request: FastifyRequest): string | null {
  // Check Authorization header
  const authHeader = request.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  // Check query parameter (for development)
  const queryToken = (request.query as any)?.token;
  if (queryToken && typeof queryToken === 'string') {
    return queryToken;
  }

  return null;
}

export default fp(authPlugin, {
  name: 'auth-plugin'
});
