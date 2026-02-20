import winston from 'winston';

const { combine, timestamp, printf, colorize, errors } = winston.format;

const logFormat = printf(({ level, message, timestamp, stack }) => {
  return `${timestamp} [${level}]: ${stack || message}`;
});

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    logFormat,
    process.env.NODE_ENV === 'development' ? colorize() : winston.format.json()
  ),
  transports: [
    new winston.transports.Console({ stderrLevels: ['error'] }),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' })
  ]
});
