import { GraphQLContext } from '@nervos/shared';
import { HealthStatus } from '@nervos/graphql-schema'

const resolvers = {
    Query: {
        health: async (_parent: any, _args: any, context: GraphQLContext): Promise<HealthStatus> => {
            const { logger } = context;

            try {
                logger.info('Health check requested');
                const uptime = process.uptime();
                const timestamp = new Date().toISOString();

                const healthStatus: HealthStatus = {
                    status: 'OK',
                    uptime,
                    timestamp
                };

                logger.info('Health check completed', { response: JSON.stringify(healthStatus) });

                return healthStatus;
            } catch (error) {
                logger.error('Health check failed', error as Error);

                return {
                    status: 'ERROR',
                    uptime: process.uptime(),
                    timestamp: new Date().toISOString()
                };
            }
        }
    },
    Mutation: {
        _empty: () => 'This is a placeholder mutation to satisfy schema requirements.'
    }
};


export default resolvers;