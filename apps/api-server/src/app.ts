import Fastify from 'fastify'
import AutoLoad from '@fastify/autoload'
import path from 'path';
import { fileURLToPath } from "url";

import { registerHooks } from './hooks'
import { config } from './configs/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const app = Fastify({
    logger: config.server.isEnableLogger,
    pluginTimeout: 10000,             // 10 seconds
    disableRequestLogging: false,     // Disable request logging in production
    trustProxy: true,                 // Trust proxy headers in production
    ajv: {
        customOptions: {
            allErrors: true,          // Collect all errors
            coerceTypes: 'array',     // Coerce types to array for better validation
            removeAdditional: 'all',  // Remove additional properties not defined in schema
            useDefaults: true,        // Use default values defined in schema
            strict: false,            // Disable strict mode for better compatibility
        },
    },
    caseSensitive: true,              // Enable case-sensitive routing
    ignoreTrailingSlash: true,        // Ignore trailing slashes in URLs
    maxParamLength: 100,              // Maximum length of URL parameters
    bodyLimit: 1048576,               // 1 MB body limit
    genReqId: (req) => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}` || '', // Use X-Request-ID header if present
});


app.register(AutoLoad, {
    dir: path.join(__dirname, "plugins")
});

export async function startServer() {
    await registerHooks(app)
    return app
}