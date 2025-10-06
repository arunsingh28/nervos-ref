import type { Logger } from '../logger.js';

export interface GraphQLLoggerOptions {
  logger: Logger;
  logQueries?: boolean;
  logMutations?: boolean;
  logSubscriptions?: boolean;
  logErrors?: boolean;
  logSlowQueries?: boolean;
  slowQueryThreshold?: number; // milliseconds
}

export function createGraphQLLogger(options: GraphQLLoggerOptions) {
  return {
    requestDidStart() {
      return {
        didResolveOperation(requestContext: any) {
          const { request, operationName, operation } = requestContext;
          const operationType = operation.operation;
          
          if (
            (operationType === 'query' && options.logQueries) ||
            (operationType === 'mutation' && options.logMutations) ||
            (operationType === 'subscription' && options.logSubscriptions)
          ) {
            options.logger.debug(`GraphQL ${operationType} started`, {
              operationName,
              query: request.query,
              variables: request.variables,
            });
          }
        },
        
        didEncounterErrors(requestContext: any) {
          if (options.logErrors) {
            const { errors, operationName } = requestContext;
            errors.forEach((error: any) => {
              options.logger.error('GraphQL error', error, {
                operationName,
                path: error.path,
                locations: error.locations,
              });
            });
          }
        },
        
        willSendResponse(requestContext: any) {
          const { request, operationName, operation } = requestContext;
          const operationType = operation.operation;
          const duration = Date.now() - requestContext.request.startTime;
          
          if (options.logSlowQueries && duration > (options.slowQueryThreshold || 1000)) {
            options.logger.warn('Slow GraphQL query detected', {
              operationName,
              operationType,
              duration,
              query: request.query,
            });
          }
          
          options.logger.debug(`GraphQL ${operationType} completed`, {
            operationName,
            duration,
          });
        }
      };
    }
  };
}