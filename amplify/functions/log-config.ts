/**
 * CloudWatch Log Configuration
 * This file contains logging utilities and configuration to help reduce CloudWatch costs
 */

export const LOG_LEVELS = {
  ERROR: 'error',
  WARN: 'warn', 
  INFO: 'info',
  DEBUG: 'debug'
} as const;

export type LogLevel = typeof LOG_LEVELS[keyof typeof LOG_LEVELS];

export class Logger {
  private static isProduction = process.env.NODE_ENV === 'production';
  private static logLevel: LogLevel = (process.env.LOG_LEVEL as LogLevel) || LOG_LEVELS.INFO;

  static error(message: string, ...args: any[]): void {
    console.error(`[ERROR] ${message}`, ...args);
  }

  static warn(message: string, ...args: any[]): void {
    if (this.logLevel === LOG_LEVELS.ERROR) return;
    console.warn(`[WARN] ${message}`, ...args);
  }

  static info(message: string, ...args: any[]): void {
    if (this.logLevel === LOG_LEVELS.ERROR || this.logLevel === LOG_LEVELS.WARN) return;
    if (this.isProduction) return; // Skip info logs in production
    console.info(`[INFO] ${message}`, ...args);
  }

  static debug(message: string, ...args: any[]): void {
    if (this.logLevel !== LOG_LEVELS.DEBUG) return;
    if (this.isProduction) return; // Skip debug logs in production
    console.debug(`[DEBUG] ${message}`, ...args);
  }

  static logSummary(operation: string, count: number, errors: number = 0): void {
    if (count > 0 || errors > 0 || !this.isProduction) {
      console.log(`[SUMMARY] ${operation}: ${count} processed, ${errors} errors`);
    }
  }
}

/**
 * CloudWatch Log Group Configuration
 * Set retention periods to reduce storage costs
 */
export const LOG_RETENTION_CONFIG = {
  // Lambda function logs - keep for 7 days in production
  LAMBDA_LOGS: process.env.NODE_ENV === 'production' ? 7 : 30,
  
  // Error logs - keep for 30 days
  ERROR_LOGS: 30,
  
  // Debug logs - keep for 3 days
  DEBUG_LOGS: 3
};

/**
 * Cost optimization recommendations:
 * 1. Set log retention to 7 days for production Lambda functions
 * 2. Use structured logging with minimal data
 * 3. Avoid logging large objects or arrays
 * 4. Use log levels to control verbosity
 * 5. Consider using CloudWatch Insights for querying instead of storing all logs
 */
