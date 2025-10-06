import { startServer } from './app.js';
import { config } from './configs/index.js';

(async () => {
    const app = await startServer();
    try {
        await app.ready();
        await app.listen({ port: config.server.port, host: config.server.host });

        const signals = ['SIGINT', 'SIGTERM'];
        signals.forEach(signal => {
            process.on(signal, async () => {
                app.log.info(`Received ${signal}, shutting down gracefully...`);
                await app.close();
                process.exit(0);
            });
        });
    } catch (err) {
        app.log.error(err);
        process.exit(1);
    }
})();