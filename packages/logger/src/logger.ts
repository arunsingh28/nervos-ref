import type {
  Logger as ILogger,
  LogLevel,
  LogContext,
  LogEntry,
  LoggerConfig
} from './types/logger.js';
import { ConsoleTransport } from './transports/console.js';
import { FileTransport } from './transports/file.js';
import { LokiTransport } from './transports/loki.js';

export class Logger implements ILogger {
  private transports: Array<ConsoleTransport | FileTransport | LokiTransport> = [];
  private context: LogContext = {};

  constructor(private config: LoggerConfig) {
    this.setupTransports();
    this.setDefaultContext();
  }

  private setupTransports(): void {
    if (this.config.enableConsole && this.config.transports.console) {
      this.transports.push(new ConsoleTransport(this.config.transports.console));
    }

    if (this.config.enableFile && this.config.transports.file) {
      this.transports.push(new FileTransport(this.config.transports.file));
    }

    if (this.config.enableLoki && this.config.transports.loki) {
      this.transports.push(new LokiTransport(this.config.transports.loki));
    }
  }

  private setDefaultContext(): void {
    this.context = {
      service: this.config.service,
      version: this.config.version,
      environment: this.config.environment,
    };
  }

  private log(level: LogLevel, message: string, error?: Error | any, context?: LogContext): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: { ...this.context, ...context },
    };

    if (error) {
      // Handle both Error objects and plain objects
      if (error instanceof Error) {
        entry.error = {
          name: error.name,
          message: error.message,
          stack: error.stack || '',
          code: (error as any).code,
        };
      } else if (typeof error === 'object' && error.message) {
        entry.error = {
          name: error.name || 'UnknownError',
          message: error.message,
          stack: error.stack,
          code: error.code,
        };
      }
    }

    this.transports.forEach(transport => {
      try {
        transport.log(entry);
      } catch (err) {
        console.error('Logger transport failed:', err);
      }
    });
  }

  trace(message: string, context?: LogContext): void {
    this.log('trace', message, undefined, context);
  }

  debug(message: string, context?: LogContext): void {
    this.log('debug', message, undefined, context);
  }

  info(message: string, context?: LogContext): void {
    this.log('info', message, undefined, context);
  }

  warn(message: string, context?: LogContext): void {
    this.log('warn', message, undefined, context);
  }

  error(message: string, error?: Error | any, context?: LogContext): void {
    this.log('error', message, error, context);
  }

  fatal(message: string, error?: Error | any, context?: LogContext): void {
    this.log('fatal', message, error, context);
  }

  // Specialized logging methods
  request(req: any, res: any, duration: number): void {
    const context: LogContext = {
      requestId: req.id || req.headers['x-request-id'],
      method: req.method,
      url: req.url || req.path,
      statusCode: res.statusCode,
      userAgent: req.headers['user-agent'],
      ip: req.ip || req.connection.remoteAddress,
      duration,
    };

    const level: LogLevel = res.statusCode >= 500 ? 'error' :
      res.statusCode >= 400 ? 'warn' : 'info';

    this.log(level, `${req.method} ${req.url} ${res.statusCode} - ${duration}ms`, undefined, context);
  }

  database(operation: string, table: string, duration: number, context?: LogContext): void {
    this.log('debug', `Database ${operation} on ${table} completed in ${duration}ms`, undefined, {
      operation,
      table,
      duration,
      ...context,
    });
  }

  auth(action: string, userId: string, success: boolean, context?: LogContext): void {
    const level: LogLevel = success ? 'info' : 'warn';
    this.log(level, `Auth ${action} ${success ? 'succeeded' : 'failed'} for user ${userId}`, undefined, {
      action,
      userId,
      success,
      ...context,
    });
  }

  business(event: string, entityType: string, entityId: string, context?: LogContext): void {
    this.log('info', `Business event: ${event} for ${entityType} ${entityId}`, undefined, {
      event,
      entityType,
      entityId,
      ...context,
    });
  }

  // Context management
  child(context: LogContext): Logger {
    const childLogger = new Logger(this.config);
    childLogger.context = { ...this.context, ...context };
    childLogger.transports = this.transports; // Share transports
    return childLogger;
  }

  setContext(context: LogContext): void {
    this.context = { ...this.context, ...context };
  }

  getContext(): LogContext {
    return { ...this.context };
  }

  // Cleanup
  destroy(): void {
    this.transports.forEach(transport => {
      if ('destroy' in transport && typeof transport.destroy === 'function') {
        transport.destroy();
      }
    });
  }
}