import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { logger } from '@arunify/logger';

export async function registerHooks(app: FastifyInstance) {
  const log = logger.child({ component: 'Hooks' });

  // Request timing
  app.addHook('onRequest', async (request: FastifyRequest) => {
    request.startTime = Date.now();
  });

  // Request logging
  app.addHook('onRequest', async (request: FastifyRequest) => {
    log.debug('Incoming request', {
      method: request.method,
      url: request.url,
      requestId: request.id,
      ip: request.ip,
      userAgent: request.headers['user-agent'],
    });
  });

  // Response logging
  app.addHook('onResponse', async (request: FastifyRequest, reply: FastifyReply) => {
    const duration = Date.now() - (request.startTime || Date.now());

    const logLevel = reply.statusCode >= 500 ? 'error' :
      reply.statusCode >= 400 ? 'warn' : 'info';

    log[logLevel]('Request completed', {
      method: request.method,
      url: request.url,
      statusCode: reply.statusCode,
      duration,
      requestId: request.id,
      userId: request.user?.id ?? 'anonymous',
    });
  });

  // Error handling
  app.addHook('onError', async (request: FastifyRequest, reply: FastifyReply, error: Error) => {
    log.error('Request error', error, {
      method: request.method,
      url: request.url,
      requestId: request.id,
      userId: request.user?.id ?? 'anonymous',
    });
  });

  // Security headers
  app.addHook('onSend', async (request: FastifyRequest, reply: FastifyReply) => {
    // Add security headers
    reply.header('X-Request-ID', request.id);
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
    reply.header('X-XSS-Protection', '1; mode=block');
  });

  log.info('Application hooks registered successfully');
}
