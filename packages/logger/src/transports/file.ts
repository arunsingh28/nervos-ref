import { writeFileSync, readFileSync, existsSync, statSync, mkdirSync } from 'fs';
import { dirname } from 'path';
import type { LogEntry, FileTransportConfig } from '../types/logger.js';
import { JsonFormatter } from '../formatters/json.js';
import { ConsoleFormatter } from '../formatters/console.js';

export class FileTransport {
  private jsonFormatter: JsonFormatter;
  private plainFormatter: ConsoleFormatter;
  private currentFile: string;

  constructor(private config: FileTransportConfig) {
    this.jsonFormatter = new JsonFormatter();
    this.plainFormatter = new ConsoleFormatter(false, true); // no colors in file logs
    this.currentFile = config.filename;
    this.ensureDirectoryExists();
  }

  log(entry: LogEntry): void {
    if (!this.shouldLog(entry.level)) return;

    this.rotateIfNeeded();

    try {
      if (this.config.format === 'plain') {
        // plain text append mode
        const formatted = this.plainFormatter.format(entry);
        writeFileSync(this.currentFile, formatted + '\n', { flag: 'a' });
      } else {
        // JSON mode → keep an array of logs
        let logs: LogEntry[] = [];

        if (existsSync(this.currentFile)) {
          try {
            const content = readFileSync(this.currentFile, 'utf8').trim();
            if (content) {
              logs = JSON.parse(content);
            }
          } catch (err) {
            console.error('Failed to parse existing JSON log file, starting fresh:', err);
          }
        }

        logs.push(entry);

        writeFileSync(this.currentFile, JSON.stringify(logs, null, 2));
      }
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  private shouldLog(level: string): boolean {
    const levels = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'];
    const currentLevel = levels.indexOf(this.config.level);
    const entryLevel = levels.indexOf(level);
    return entryLevel >= currentLevel;
  }

  private rotateIfNeeded(): void {
    if (!existsSync(this.currentFile)) return;

    const stats = statSync(this.currentFile);
    const maxSizeBytes = this.parseSize(this.config.maxSize);

    if (stats.size >= maxSizeBytes) {
      this.rotateFile();
    }
  }

  private rotateFile(): void {
    const baseName = this.config.filename.replace(/\.log$/, '');
    const extension = '.log';

    for (let i = this.config.maxFiles - 1; i > 0; i--) {
      const oldFile = `${baseName}.${i}${extension}`;
      const newFile = `${baseName}.${i + 1}${extension}`;

      if (existsSync(oldFile)) {
        if (i === this.config.maxFiles - 1) {
          try {
            require('fs').unlinkSync(oldFile);
          } catch (error) {
            console.error('Failed to delete old log file:', error);
          }
        } else {
          try {
            require('fs').renameSync(oldFile, newFile);
          } catch (error) {
            console.error('Failed to rotate log file:', error);
          }
        }
      }
    }

    const rotatedFile = `${baseName}.1${extension}`;
    try {
      require('fs').renameSync(this.currentFile, rotatedFile);
    } catch (error) {
      console.error('Failed to rotate current log file:', error);
    }
  }

  private parseSize(size: string): number {
    const units: Record<string, number> = {
      B: 1,
      KB: 1024,
      MB: 1024 * 1024,
      GB: 1024 * 1024 * 1024,
    };

    const match = size.match(/^(\d+)(B|KB|MB|GB)$/i);
    if (!match) {
      throw new Error(`Invalid size format: ${size}`);
    }

    const [, value, unit] = match;
    return parseInt(value) * units[unit.toUpperCase()];
  }

  private ensureDirectoryExists(): void {
    const dir = dirname(this.currentFile);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
  }
}
