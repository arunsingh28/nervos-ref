import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { logger } from "@arunify/logger"
import fp from "fastify-plugin";
import mercurius, { MercuriusContext } from "mercurius";
import { fileURLToPath } from "url";
import path from "path";
import { loadFilesSync } from "@graphql-tools/load-files";
import { mergeResolvers } from "@graphql-tools/merge";
import { makeExecutableSchema } from "@graphql-tools/schema";
import { DocumentNode, ExecutionResult, GraphQLSchema } from "graphql";

import { typeDefs as externalTypeDefs } from "@nervos/graphql-schema";
import { GraphQLContext } from "@nervos/shared";
import { AuthContext, AuthenticatedUser } from "@nervos/auth";

import { calculateQueryComplexity } from '../utils/complexityCal.js'
import { config } from "../configs/index.js";
import { version } from '../../package.json'

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


async function graphqlPlugin(fastify: FastifyInstance) {
    const log = logger.child({ component: 'GraphQLPlugin', service: 'api-server', environment: process.env["NODE_ENV"] || 'development', version });

    try {
        if (!externalTypeDefs) {
            throw new Error('No GraphQL schema found in @nervos/graphql-schema package');
        }
        log.info('Using external GraphQL schema from @nervos/graphql-schema');
        // Load all resolver files from the resolvers directory
        const resolversArray = loadFilesSync(
            path.join(__dirname, '../core/resolvers/**/*'),
            { extensions: ['ts', 'js'], recursive: true, ignoredExtensions: ['**/*.d.ts'] }
        );
        log.info(`Loaded ${resolversArray.length} GraphQL resolver files`);
        if (resolversArray.length === 0) {
            throw new Error('No GraphQL resolvers found. Please create resolvers in src/graphql/core/resolvers/');
        }
        const resolvers = mergeResolvers(resolversArray);

        const executableSchema = makeExecutableSchema({
            typeDefs: externalTypeDefs,
            resolvers,
        });
        // Register Mercurius plugin
        await fastify.register(mercurius as any, {
            schema: executableSchema,
            graphiql: config.features.graphql.graphiql,
            path: config.features.graphql.path,
            ide: config.features.graphql.idePath,
            jit: config.features.graphql.jit,
            allowBatchedQueries: config.features.graphql.batching,
            persistedQueries: config.features.graphql.persistedQueries,
            context: (req: FastifyRequest, _: FastifyReply): GraphQLContext => {
                const requestLogger = logger.child({
                    component: 'GraphQLRequest',
                    requestId: req.id,
                    url: req.url,
                    method: req.method,
                    userId: req.user?.id || 'anonymous',
                    username: req.user?.username || 'anonymous',
                })
                const user = req.user as AuthenticatedUser | null;
                const authContext = req.authContext as AuthContext | null;
                const token = req.token as string | null;

                if (user) {
                    requestLogger.setContext({ userId: user.id, username: user.username, role: user.roles.join(',') });
                } else {
                    requestLogger.error("Unauthenticated request");
                    requestLogger.setContext({ userId: 'anonymous', username: 'anonymous', role: 'guest' });
                }
                return {
                    logger: requestLogger,
                    postgres: fastify.postgres,
                    mongodb: fastify.mongodb,
                    requestId: req.id,
                    auth: fastify.auth,
                    user: user ? {
                        ...user,
                        roles: user.roles || ['guest'],      // Default to 'guest' role if unauthenticated
                        permissions: user.permissions || [], // Use permissions as Permission[]
                        companyId: user.companyId ?? '',     // Ensure companyId is always a string 
                    } : null,
                    authContext: authContext || null,
                    token: token || null,
                    request: {
                        headers: req.headers as Record<string, string>,
                        ip: req.ip,
                        userAgent: req.headers['user-agent'] || '',
                    }
                }
            },
            queryDepth: false,
            preExecution: async (
                schema: GraphQLSchema,
                document: DocumentNode,
                operationName: string | undefined,
                variables: Record<string, any> | undefined,
                context: GraphQLContext
            ) => {
                const complexity = calculateQueryComplexity(document, config.features.graphql.maxQueryComplexity);
                if (complexity > config.features.graphql.maxQueryComplexity) {
                    throw new Error(`Query complexity exceeds maximum allowed complexity of ${config.features.graphql.maxQueryComplexity}`);
                }
                log.info("Query complexity calculated", { complexity, operationName, variables });
                return { schema, document, operationName, variables, context };
            },
            errorFormatter: (execution: ExecutionResult, context: MercuriusContext) => {
                const error = execution.errors?.[0];

                log.error("GraphQL error", error || execution, {
                    requestId: context.reply.request.id,
                    userId: context.reply.request.user?.id ?? 'anonymous',
                    operationName: (context.reply.request.body as any)?.operationName,
                });

                return {
                    statusCode: execution.errors ? 400 : 500,
                    response: execution,
                };
            },
        });

        log.info("GraphQL plugin registered successfully", {
            path: config.features.graphql.path,
            graphiql: config.features.graphql.graphiql,
            maxComplexity: config.features.graphql.maxQueryComplexity,
        });
    } catch (error) {
        log.error("Error loading GraphQL schema or resolvers", { error });
        throw error;
    }
}


export default fp(graphqlPlugin,{
    name: 'graphql-plugin',
    dependencies: [
        'auth-plugin'
    ]
})


