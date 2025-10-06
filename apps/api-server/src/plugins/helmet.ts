import { logger } from '@arunify/logger'
import fp from 'fastify-plugin';
import helmet from '@fastify/helmet';
import type { FastifyInstance } from 'fastify';

export const helmetMiddleware = fp(async function (fastify: FastifyInstance) {
  await fastify.register(helmet, {
    // Content Security Policy
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:"],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        manifestSrc: ["'self'"],
      },
    },

    // Cross-Origin settings
    crossOriginEmbedderPolicy: false, // Allow GraphQL Playground in development
    crossOriginResourcePolicy: {
      policy: process.env["NODE_ENV"] === 'production' ? 'same-origin' : 'cross-origin'
    },

    // HSTS - only in production with HTTPS
    hsts: process.env["NODE_ENV"] === 'production' ? {
      maxAge: 31536000, // 1 year
      includeSubDomains: true,
      preload: true
    } : false,

    // Other security headers
    noSniff: true,
    frameguard: { action: 'deny' },
    xssFilter: true,
    referrerPolicy: { policy: 'same-origin' },

    // Hide powered by header
    hidePoweredBy: true,
  });

  logger.info('Helmet security middleware registered', {
    service: 'api-server',
    environment: process.env["NODE_ENV"] || 'development',
  });
}, {
  name: 'helmet-middleware',
  fastify: '4.x'
});