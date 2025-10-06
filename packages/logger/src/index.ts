import { Logger } from './logger.js';
import { LoggerConfig, LogLevel } from './types/logger.js';

export * from './types/logger.js';
export * from './formatters/json.js';
export * from './formatters/console.js';
export * from './transports/console.js';
export * from './transports/file.js';
export * from './transports/loki.js';
export * from './middleware/fastify.js';
export * from './middleware/graphql.js';

// Factory function for easy setup
export function createLogger(config: Partial<LoggerConfig> = {}): Logger {
    const defaultConfig: LoggerConfig = {
        level: (process.env?.['LOG_LEVEL'] as LogLevel) || 'info',
        service: process.env?.['SERVICE_NAME'] || 'nervos-backend',
        version: process.env?.['SERVICE_VERSION'] || '1.0.0',
        environment: process.env?.['NODE_ENV'] || 'development',
        enableConsole: true,
        enableFile: process.env?.['NODE_ENV'] === 'production',
        enableLoki: process.env?.['LOKI_URL'] ? true : false,
        transports: {
            console: {
                level: (process.env?.['LOG_LEVEL'] as LogLevel) || 'info',
                colorize: process.env?.['NODE_ENV'] !== 'production',
                prettyPrint: process.env?.['NODE_ENV'] !== 'production',
            },
            file: {
                level: 'info',
                filename: process.env?.['LOG_FILE'] || './logs/app.log',
                maxSize: process.env?.['LOG_MAX_SIZE'] || '100MB',
                maxFiles: parseInt(process.env?.['LOG_MAX_FILES'] || '5'),
                compress: true,
                format: process.env?.['LOG_FILE_FORMAT'] === 'json' ? 'json' : 'plain',
            },
            loki: {
                level: 'info',
                host: process.env?.['LOKI_URL'] || 'http://localhost:3100',
                basicAuth: {
                    username: process.env?.['LOKI_USERNAME'] || '',
                    password: process.env?.['LOKI_PASSWORD'] || '',
                },
                labels: {
                    service: process.env?.['SERVICE_NAME'] || 'nervos-backend',
                    environment: process.env?.['NODE_ENV'] || 'development',
                },
                batchSize: parseInt(process.env?.['LOKI_BATCH_SIZE'] || '100'),
                flushInterval: parseInt(process.env?.['LOKI_FLUSH_INTERVAL'] || '5000'),
            },
        },
    };

    const mergedConfig = { ...defaultConfig, ...config };
    return new Logger(mergedConfig);
}

export const logger = createLogger();



