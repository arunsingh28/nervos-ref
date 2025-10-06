import {  FastifyRequest,FastifyReply, FastifyInstance } from 'fastify';
import type { Logger } from '../logger.js';
import { randomUUID } from 'crypto';

export interface FastifyLoggerOptions {
  logger: Logger;
  genReqId?: (req: FastifyRequest) => string;
  includeRequestBody?: boolean;
  includeResponseBody?: boolean;
  excludePaths?: string[];
}

export function fastifyLogger(options: FastifyLoggerOptions) {
  return async function (fastify: FastifyInstance) {
    // Add request ID generation
    fastify.addHook('onRequest', async (request, reply: FastifyReply) => {
      const reqId = options.genReqId ?
        options.genReqId(request) :
        request.headers['x-request-id'] as string || randomUUID();
      
      request.id = reqId;
      reply.header('x-request-id', reqId);
      
      // Attach logger with request context
      // @ts-ignore
      request.log = options.logger.child({
        requestId: reqId,
        method: request.method,
        url: request.url,
        userAgent: request.headers['user-agent'],
        ip: request.ip,
      }) 
      
      // Skip logging for excluded paths
      if (options.excludePaths?.includes(request.url)) {
        return;
      }
      
      request.log.info('Request started');
      
      if (options.includeRequestBody && request.body) {
        request.log.debug('Request body');
      }
    });
    
    // Log response
    fastify.addHook('onResponse', async (request, reply) => {
      if (options.excludePaths?.includes(request.url)) {
        return;
      }
      
      const duration = reply.getResponseTime();
      
      options.logger.request(request, reply, duration);
      
      if (options.includeResponseBody && reply.sent) {
        request.log.debug('Response body');
      }
    });
    
    // Log errors
    fastify.addHook('onError', async (request, reply, error) => {
      request.log.error('Request error');
    });
  };
}

