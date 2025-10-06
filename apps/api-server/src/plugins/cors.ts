import fp from 'fastify-plugin';
import cors from '@fastify/cors';
import { logger } from '@arunify/logger'
import type { FastifyInstance } from 'fastify';
import type { CorsOptions } from '../types/fastify.js';

export const corsMiddleware = fp<CorsOptions>(async function (
  fastify: FastifyInstance,
  opts: CorsOptions
) {
  await fastify.register(cors, {
    origin: opts.origin,
    credentials: opts.credentials,
    methods: opts.methods || ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: opts.allowedHeaders || [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-Request-ID',
      'X-Correlation-ID',
      'Accept',
      'Origin',
    ],
    exposedHeaders: opts.exposedHeaders || [
      'X-Request-ID',
      'X-Rate-Limit-Limit',
      'X-Rate-Limit-Remaining',
      'X-Rate-Limit-Reset',
    ],
    maxAge: opts.maxAge || 86400, // 24 hours
  });

  logger.info('CORS middleware registered', {
    origin: opts.origin,
    credentials: opts.credentials,
  });
}, {
  name: 'cors-plugin',
  fastify: '4.x'
});