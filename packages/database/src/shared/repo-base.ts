import { createLogger, type Logger } from '@arunify/logger';

export abstract class BaseRepository {
  protected logger: Logger;

  constructor(logger?: Logger) {
    this.logger = logger || createLogger();
  }

  protected logOperation(operation: string, table: string, startTime: number, context?: any): void {
    const duration = Date.now() - startTime;
    this.logger.database(operation, table, duration, context);
  }

  protected logError(operation: string, table: string, error: any, context?: any): void {
    this.logger.error(`Database ${operation} failed on ${table}`, error, {
      operation,
      table,
      ...context
    });
  }

  protected startTimer(): number {
    return Date.now();
  }
}