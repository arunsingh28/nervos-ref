import { logger } from '@arunify/logger'
import fp from 'fastify-plugin';
import type { FastifyInstance, FastifyRequest, FastifyReply, FastifyError } from 'fastify';
import { ValidationError as FastifyValidationError } from '../types/fastify.js';

// Custom error classes
export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code: string = 'INTERNAL_ERROR',
    public isOperational: boolean = true
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string, public errors: FastifyValidationError[]) {
    super(message, 400, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}

export class AuthenticationError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, 'AUTHENTICATION_ERROR');
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(message, 403, 'AUTHORIZATION_ERROR');
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND_ERROR');
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super(message, 409, 'CONFLICT_ERROR');
    this.name = 'ConflictError';
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Rate limit exceeded') {
    super(message, 429, 'RATE_LIMIT_ERROR');
    this.name = 'RateLimitError';
  }
}

export const errorHandlingHook = fp(async function (fastify: FastifyInstance) {
  // Set global error handler
  fastify.setErrorHandler(async (error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
    const duration = Date.now() - request.startTime;

    // Handle different types of errors
    if (error instanceof ValidationError) {
      return reply.status(400).send({
        success: false,
        error: 'Validation Error',
        message: error.message,
        errors: error.errors,
        meta: {
          timestamp: new Date().toISOString(),
          requestId: request.requestId,
          duration,
        },
      });
    }

    if (error instanceof AppError) {
      logger.warn('Application error', {
        errorCode: error.code,
        statusCode: error.statusCode,
        message: error.message,
        isOperational: error.isOperational,
        duration,
      });

      return reply.status(error.statusCode).send({
        success: false,
        error: error.name,
        message: error.message,
        code: error.code,
        meta: {
          timestamp: new Date().toISOString(),
          requestId: request.requestId,
          duration,
        },
      });
    }

    // Handle Fastify validation errors
    if (error.validation) {
      const validationErrors: FastifyValidationError[] = error.validation.map(err => ({
        field: err.instancePath || err.schemaPath,
        message: err.message || 'Validation failed',
        code: err.keyword,
      }));

      return reply.status(400).send({
        success: false,
        error: 'Validation Error',
        message: 'Request validation failed',
        errors: validationErrors,
        meta: {
          timestamp: new Date().toISOString(),
          requestId: request.requestId,
          duration,
        },
      });
    }

    // Handle database errors
    if (error.code === '23505') { // Unique constraint violation
      return reply.status(409).send({
        success: false,
        error: 'Conflict',
        message: 'Resource already exists',
        code: 'UNIQUE_VIOLATION',
        meta: {
          timestamp: new Date().toISOString(),
          requestId: request.requestId,
          duration,
        },
      });
    }

    if (error.code === '23503') { // Foreign key violation
      return reply.status(400).send({
        success: false,
        error: 'Validation Error',
        message: 'Invalid reference to related resource',
        code: 'FOREIGN_KEY_VIOLATION',
        meta: {
          timestamp: new Date().toISOString(),
          requestId: request.requestId,
          duration,
        },
      });
    }

    // Handle JWT errors
    if (error.message?.includes('jwt')) {
      return reply.status(401).send({
        success: false,
        error: 'Authentication Error',
        message: 'Invalid or expired token',
        code: 'TOKEN_ERROR',
        meta: {
          timestamp: new Date().toISOString(),
          requestId: request.requestId,
          duration,
        },
      });
    }

    // Log unexpected errors
    logger.error('Unhandled error', error, {
      statusCode: error.statusCode || 500,
      duration,
      stack: error.stack,
    });

    // Return generic error for unexpected errors
    return reply.status(error.statusCode || 500).send({
      success: false,
      error: 'Internal Server Error',
      message: process.env["NODE_ENV"] === 'development'
        ? error.message
        : 'An unexpected error occurred',
      code: 'INTERNAL_ERROR',
      meta: {
        timestamp: new Date().toISOString(),
        requestId: request.requestId,
        duration,
      },
    });
  });

  // Add helper methods to reply object
  fastify.decorateReply('sendSuccess', function <T>(this: FastifyReply, data: T, message = 'Success') {
    return this.send({
      success: true,
      data,
      message,
      meta: {
        timestamp: new Date().toISOString(),
        requestId: this.request.requestId,
      },
    });
  });

  fastify.decorateReply('sendError', function (this: FastifyReply, message: string, code = 'ERROR', statusCode = 500) {
    return this.status(statusCode).send({
      success: false,
      error: message,
      code,
      meta: {
        timestamp: new Date().toISOString(),
        requestId: this.request.requestId,
      },
    });
  });

  fastify.decorateReply('sendValidationError', function (this: FastifyReply, errors: FastifyValidationError[]) {
    return this.status(400).send({
      success: false,
      error: 'Validation Error',
      message: 'Request validation failed',
      errors,
      meta: {
        timestamp: new Date().toISOString(),
        requestId: this.request.requestId,
      },
    });
  });

  logger.error('Error handling hook registered');
}, {
  name: 'error-handling-hook',
  fastify: '4.x'
});