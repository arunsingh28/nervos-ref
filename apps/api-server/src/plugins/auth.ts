import { FastifyInstance, FastifyRequest } from "fastify";
import { logger } from "@arunify/logger";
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
      throw new Error(`Invalid whitelist: ${validation.errors.join(', ')}`);
    }

    WhitelistUtils.logConfig(whitelist, log);

    // Create auth repository
    const authRepository = new AuthRepository(
      (fastify as any).postgres,
      logger.child({ component: 'AuthRepository' })
    );

    // Decorate fastify instance
    fastify.decorate('auth', authPackage);
    fastify.decorate('authRepository', authRepository);

    // Auth hook
    fastify.addHook('onRequest', async (request, reply) => {
      const startTime = Date.now();

      // Skip auth for OPTIONS requests
      if (options.skipAuthForOptions && request.method === 'OPTIONS') {
        return;
      }

      // Skip auth for health endpoints
      if (options.skipAuthForHealth && request.url.startsWith('/health')) {
        return;
      }

      // Only process GraphQL requests
      if (!request.url.startsWith('/graphql')) {
        return;
      }

      try {
        let skipAuth = false;

        // Check if operation is whitelisted
        if (request.method === 'POST' && request.body) {
          const body = request.body as any;

          if (body.query) {
            const operationInfo = parseGraphQLOperation(body.query);
            const operationName = body.operationName || operationInfo.operationName;

            if (operationInfo.operationType) {
              skipAuth = operationInfo.fieldNames.some(fieldName =>
                isOperationWhitelisted(
                  operationName,
                  operationInfo.operationType!,
                  fieldName,
                  whitelist
                )
              );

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

        if (skipAuth) {
          log.debug('Skipping auth for whitelisted operation', {
            requestId: request.id,
          });
          return;
        }

        // Perform authentication
        const token = extractTokenFromRequest(request);

        if (token) {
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
            roles: user.roles,
            requestId: request.id,
            duration: Date.now() - startTime,
          });
        } else {
          log.debug('No auth token provided', {
            requestId: request.id,
          });
        }
      } catch (error) {
        log.warn('Authentication failed', {
          error: error instanceof Error ? error.message : String(error),
          requestId: request.id,
          duration: Date.now() - startTime,
        });
      }
    });

    log.info('Auth plugin registered successfully', {
      whitelistedQueries: whitelist.queries,
      whitelistedMutations: whitelist.mutations,
    });
  } catch (error) {
    log.error('Failed to register auth plugin', error as Error);
    throw error;
  }
}

function extractTokenFromRequest(request: FastifyRequest): string | null {
  const authHeader = request.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  const queryToken = (request.query as any)?.token;
  if (queryToken && typeof queryToken === 'string') {
    return queryToken;
  }

  return null;
}

export default fp(authPlugin, {
  name: 'auth-plugin',
  dependencies: [],
});


