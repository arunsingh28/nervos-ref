import type { LogEntry } from '../types/logger.js';

const COLORS = {
  trace: '\x1b[37m',    // white
  debug: '\x1b[36m',    // cyan
  info: '\x1b[32m',     // green
  warn: '\x1b[33m',     // yellow
  error: '\x1b[31m',    // red
  fatal: '\x1b[35m',    // magenta
  reset: '\x1b[0m'
};

const LEVELS = {
  trace: 'TRC',
  debug: 'DBG', 
  info: 'INF',
  warn: 'WRN',
  error: 'ERR',
  fatal: 'FTL'
};

export class ConsoleFormatter {
  constructor(
    private colorize: boolean = true,
    private prettyPrint: boolean = true
  ) {}

  format(entry: LogEntry): string {
    if (this.prettyPrint) {
      return this.formatPretty(entry);
    }
    return JSON.stringify(entry);
  }

  private formatPretty(entry: LogEntry): string {
    const timestamp = new Date(entry.timestamp).toISOString();
    const level = LEVELS[entry.level];
    const color = this.colorize ? COLORS[entry.level] : '';
    const reset = this.colorize ? COLORS.reset : '';
    
    let output = `${color}${timestamp} [${level}]${reset} ${entry.message}`;
    
    // Add context if present
    if (Object.keys(entry.context).length > 0) {
      const contextStr = this.formatContext(entry.context);
      output += ` ${contextStr}`;
    }
    
    // Add error if present
    if (entry.error) {
      output += `\n${color}Error: ${entry.error.name}: ${entry.error.message}${reset}`;
      if (entry.error.stack) {
        output += `\n${entry.error.stack}`;
      }
    }
    
    return output;
  }
  
  private formatContext(context: Record<string, string>): string {
    const important = ['requestId', 'userId', 'companyId', 'traceId'];
    const items: string[] = [];
    
    // Add important context first
    important.forEach(key => {
      if (context[key]) {
        items.push(`${key}=${context[key]}`);
      }
    });
    
    // Add other context
    Object.entries(context).forEach(([key, value]) => {
      if (!important.includes(key) && value !== undefined) {
        items.push(`${key}=${value}`);
      }
    });
    
    return items.length > 0 ? `{${items.join(', ')}}` : '';
  }
}