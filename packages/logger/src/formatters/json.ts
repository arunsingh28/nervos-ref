import type { LogEntry } from '../types/logger.js';

export class JsonFormatter {
  format(entry: LogEntry): string {
    return JSON.stringify(entry);
  }
}
