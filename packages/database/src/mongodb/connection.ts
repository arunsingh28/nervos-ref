import mongoose from 'mongoose';
import { log as logger } from '../shared/logger.js';

export type { Connection as MongoDatabase } from 'mongoose';

// Connection configuration
export interface MongoConfig {
  connectionString: string;
  maxPoolSize?: number;
  serverSelectionTimeoutMS?: number;
  socketTimeoutMS?: number;
}

let isConnected = false;

export async function createMongoConnection(config: MongoConfig): Promise<void> {
  if (isConnected) {
    return;
  }
  try {
    await mongoose.connect(config.connectionString, {
      maxPoolSize: config.maxPoolSize || 10,
      serverSelectionTimeoutMS: config.serverSelectionTimeoutMS || 5000,
      socketTimeoutMS: config.socketTimeoutMS || 45000,
    });

    isConnected = true;

    // Handle connection events
    mongoose.connection.on('error', (error) => {
      logger.error('MongoDB connection error:', {
        error: (error as Error).message,
        component: 'database:MongoDB',
      });
      isConnected = false;
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected', {
        component: 'database:MongoDB',
      });
      isConnected = false;
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected', {
        component: 'database:MongoDB',
      });
      isConnected = true;
    });

  } catch (error) {
    logger.error('MongoDB connection failed:', {
      error: (error as Error).message,
      component: 'database:MongoDB',
    });
    throw error;
  }
}

export async function disconnectMongoDB(): Promise<void> {
  if (isConnected) {
    await mongoose.disconnect();
    isConnected = false;
    logger.info('MongoDB disconnected', {
      component: 'database:MongoDB',
    });
  }
}

export async function closeMongoConnection(): Promise<void> {
  if (isConnected) {
    await mongoose.connection.close();
    isConnected = false;
    logger.info('MongoDB connection closed', {
      component: 'database:MongoDB',
    });
  }
}

export async function mongoHealthCheck(): Promise<boolean> {
  try {
    if (!isConnected) return false;

    await mongoose.connection.db?.admin().ping();
    logger.info('MongoDB connection is healthy', {
      component: 'database:MongoDB',
    });
    return true;
  } catch (error) {
    logger.error('MongoDB health check failed:', {
      error: (error as Error).message,
      component: 'database:MongoDB',
    });
    return false;
  }
}

export function getMongoConnection() {
  if (!isConnected) {
    throw new Error('MongoDB not connected. Call connectMongoDB() first.');
  }
  return mongoose.connection;
}

