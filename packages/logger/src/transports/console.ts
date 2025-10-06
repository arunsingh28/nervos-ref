import type { LogEntry, ConsoleTransportConfig } from '../types/logger.js';
import { ConsoleFormatter } from '../formatters/console.js';

export class ConsoleTransport {
  private formatter: ConsoleFormatter;
  
  constructor(private config: ConsoleTransportConfig) {
    this.formatter = new ConsoleFormatter(config.colorize, config.prettyPrint);
  }
  
  log(entry: LogEntry): void {
    if (!this.shouldLog(entry.level)) {
      return;
    }
    
    const formatted = this.formatter.format(entry);
    
    switch (entry.level) {
      case 'error':
      case 'fatal':
        console.error(formatted);
        break;
      case 'warn':
        console.warn(formatted);
        break;
      default:
        console.log(formatted);
    }
  }
  
  private shouldLog(level: string): boolean {
    const levels = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'];
    const currentLevel = levels.indexOf(this.config.level);
    const entryLevel = levels.indexOf(level);
    return entryLevel >= currentLevel;
  }
}