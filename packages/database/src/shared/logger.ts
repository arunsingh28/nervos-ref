import { logger } from "@arunify/logger";
import { version } from '../../package.json'

export const log = logger.child({
    version: version,
    service: '@nervos/database'
});