import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { logger } from '@arunify/logger';
import {
    createPostgresConnection,
    createMongoConnection,
    healthCheck,
    mongoHealthCheck,
    getDatabase as getPostgresDb,
    getMongoConnection as getMongoDb,
    closeConnection as closePostgresConnection,
    closeMongoConnection,
    type PostgresDatabase,
    type MongoDatabase,
} from '@nervos/database';
import { config } from '../configs/index.js';

async function databasePlugin(fastify: FastifyInstance) {
    const log = logger.child({ component: 'DatabasePlugin' });

    try {
        log.info('Initializing database connections...');

        // Initialize Postgres
        log.info('Connecting to PostgreSQL...', {
            host: config.database.postgres.connectionString.split('@')[1]?.split('/')[0],
        });

        createPostgresConnection(config.database.postgres);
        const postgresHealthy = await healthCheck();

        if (!postgresHealthy) {
            throw new Error('PostgreSQL health check failed');
        }

        const postgres = getPostgresDb();

        if (!postgres) {
            throw new Error('Failed to get Postgres connection');
        }

        // Initialize MongoDB
        log.info('Connecting to MongoDB...');
        await createMongoConnection(config.database.mongodb);
        const mongoHealthy = await mongoHealthCheck();

        if (!mongoHealthy) {
            throw new Error('MongoDB health check failed');
        }

        const mongodb = getMongoDb();

        if (!mongodb) {
            throw new Error('Failed to get MongoDB connection');
        }

        fastify.decorate('postgres', postgres);
        fastify.decorate('mongodb', mongodb);

        log.info('Database connections initialized successfully', {
            postgres: true,
            mongodb: true,
        });

        // Graceful shutdown
        fastify.addHook('onClose', async () => {
            log.info('Closing database connections...');
            try {
                await closePostgresConnection();
                await closeMongoConnection();
                log.info('Database connections closed successfully');
            } catch (error) {
                log.error('Error closing database connections', error as Error);
            }
        });

    } catch (error) {
        log.error('Failed to initialize database connections', error as Error);
        throw error;
    }
}

export default fp(databasePlugin, {
    name: 'database-plugin',
});
