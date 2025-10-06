import dotenv from "dotenv";
dotenv.config({ path: '../../.env', quiet: true });
import { DatabaseConfig, MongoConfig } from '@nervos/database'

export const config = {
    server: {
        host: process.env["HOST"] || 'localhost',
        port: parseInt(process.env["PORT"] || '4000', 10),
        isEnableLogger: (process.env["ENABLE_LOGGER"] || 'true') === 'true',
    },
    database: {
        postgres: {
            connectionString: process.env["POSTGRES_URL"] || "postgresql://postgres:password@localhost:5432/nervos",
            idleTimeout: 30,
            maxConnections: 20,
            ssl: process.env["POSTGRES_SSL"] === 'true',
        } as DatabaseConfig,
        mongodb: {
            connectionString: process.env["MONGODB_URL"] || 'mongodb://localhost:27017/nervos',
            maxPoolSize: 20,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
        } as MongoConfig,
    },
    features: {
        graphql: {
            graphiql: true,
            path: '/graphql',
            idePath: '/graphql/ide',
            jit: 1,
            batching: 1,
            persistedQueries: 1,
            maxQueryComplexity: 10,
        },
    },
} as const