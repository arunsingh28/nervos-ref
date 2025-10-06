import type { LogEntry, LokiTransportConfig } from '../types/logger.js';

interface LokiStream {
  stream: Record<string, string>;
  values: Array<[string, string]>;
}

interface LokiPayload {
  streams: LokiStream[];
}

export class LokiTransport {
  private buffer: LogEntry[] = [];
  private flushTimer: NodeJS.Timeout | null = null;
  
  constructor(private config: LokiTransportConfig) {
    this.startFlushTimer();
  }
  
  log(entry: LogEntry): void {
    if (!this.shouldLog(entry.level)) {
      return;
    }
    
    this.buffer.push(entry);
    
    if (this.buffer.length >= this.config.batchSize) {
      this.flush();
    }
  }
  
  private shouldLog(level: string): boolean {
    const levels = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'];
    const currentLevel = levels.indexOf(this.config.level);
    const entryLevel = levels.indexOf(level);
    return entryLevel >= currentLevel;
  }
  
  private startFlushTimer(): void {
    this.flushTimer = setInterval(() => {
      if (this.buffer.length > 0) {
        this.flush();
      }
    }, this.config.flushInterval);
  }
  
  private async flush(): Promise<void> {
    if (this.buffer.length === 0) return;
    
    const entries = [...this.buffer];
    this.buffer = [];
    
    try {
      await this.sendToLoki(entries);
    } catch (error) {
      console.error('Failed to send logs to Loki:', error);
      // Re-add failed entries back to buffer for retry
      this.buffer.unshift(...entries);
    }
  }
  
  private async sendToLoki(entries: LogEntry[]): Promise<void> {
    const payload: LokiPayload = {
      streams: this.groupByLabels(entries)
    };
    
    const url = `${this.config.host}/loki/api/v1/push`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (this.config.basicAuth) {
      const auth = Buffer.from(
        `${this.config.basicAuth.username}:${this.config.basicAuth.password}`
      ).toString('base64');
      headers['Authorization'] = `Basic ${auth}`;
    }
    
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    
    if (!response.ok) {
      throw new Error(`Loki API returned ${response.status}: ${response.statusText}`);
    }
  }
  
  private groupByLabels(entries: LogEntry[]): LokiStream[] {
    const streamMap = new Map<string, LokiStream>();
    
    entries.forEach(entry => {
      const labels = {
        ...this.config.labels,
        level: entry.level,
        service: entry.context.service || 'unknown',
        environment: entry.context.environment || 'unknown',
      };
      
      const labelKey = JSON.stringify(labels);
      
      if (!streamMap.has(labelKey)) {
        streamMap.set(labelKey, {
          stream: labels,
          values: []
        });
      }
      
      const stream = streamMap.get(labelKey)!;
      const timestamp = new Date(entry.timestamp).getTime() * 1000000; // nanoseconds
      const logLine = JSON.stringify(entry);
      
      stream.values.push([timestamp.toString(), logLine]);
    });
    
    return Array.from(streamMap.values());
  }
  
  destroy(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
    
    if (this.buffer.length > 0) {
      this.flush().catch(console.error);
    }
  }
}