export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export interface LogContext {
  requestId?: string;
  userId?: string;
  companyId?: string;
  sessionId?: string;
  correlationId?: string;
  traceId?: string;
  spanId?: string;
  service?: string;
  version?: string;
  environment?: string;
  [key: string]: any;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context: LogContext;
  error?: {
    name: string;
    message: string;
    stack?: string;
    code?: string;
  };
  duration?: number;
  statusCode?: number;
  method?: string;
  url?: string;
  userAgent?: string;
  ip?: string;
}

export interface LoggerConfig {
  level: LogLevel;
  service: string;
  version: string;
  environment: string;
  enableConsole: boolean;
  enableFile: boolean;
  enableLoki: boolean;
  transports: {
    console?: ConsoleTransportConfig;
    file?: FileTransportConfig;
    loki?: LokiTransportConfig;
  };
}

export interface ConsoleTransportConfig {
  level: LogLevel;
  colorize: boolean;
  prettyPrint: boolean;
}

export interface FileTransportConfig {
  level: LogLevel;
  filename: string;
  maxSize: string;
  maxFiles: number;
  compress: boolean;
  format?: 'json' | 'plain';
}

export interface LokiTransportConfig {
  level: LogLevel;
  host: string;
  basicAuth?: {
    username: string;
    password: string;
  };
  labels: Record<string, string>;
  batchSize: number;
  flushInterval: number;
}

export interface Logger {
  trace(message: string, context?: LogContext): void;
  debug(message: string, context?: LogContext): void;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, error?: Error, context?: LogContext): void;
  fatal(message: string, error?: Error, context?: LogContext): void;
  
  // Specialized logging methods
  request(req: any, res: any, duration: number): void;
  database(operation: string, table: string, duration: number, context?: LogContext): void;
  auth(action: string, userId: string, success: boolean, context?: LogContext): void;
  business(event: string, entityType: string, entityId: string, context?: LogContext): void;
  
  // Context management
  child(context: LogContext): Logger;
  setContext(context: LogContext): void;
  getContext(): LogContext;
}