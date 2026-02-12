const winston = require('winston');
const path = require('path');
const { environment } = require('../config/environment');

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
    let log = `${timestamp} [${level.toUpperCase()}]: ${message}`;
    if (Object.keys(meta).length > 0) {
      log += ` ${JSON.stringify(meta)}`;
    }
    if (stack) {
      log += `\n${stack}`;
    }
    return log;
  })
);

// Define transports
const transports = [
  // Console transport
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      logFormat
    ),
  }),
];

// Add file transport in production
if (environment.isProduction) {
  const logDir = path.dirname(environment.logFilePath);
  
  transports.push(
    // Error log file
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      format: logFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    // Combined log file
    new winston.transports.File({
      filename: environment.logFilePath,
      format: logFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );
}

// Create logger instance
const logger = winston.createLogger({
  level: environment.logLevel,
  transports,
  exitOnError: false,
});

// Create stream for Morgan
logger.stream = {
  write: (message) => {
    logger.info(message.trim());
  },
};

// Helper methods
const logRequest = (req, message = 'Request received') => {
  logger.info(message, {
    method: req.method,
    url: req.url,
    userId: req.userId || 'anonymous',
    ip: req.ip,
  });
};

const logResponse = (req, res, message = 'Response sent') => {
  logger.info(message, {
    method: req.method,
    url: req.url,
    status: res.statusCode,
    userId: req.userId || 'anonymous',
  });
};

const logError = (error, req = null) => {
  const errorInfo = {
    message: error.message,
    stack: error.stack,
  };
  
  if (req) {
    errorInfo.method = req.method;
    errorInfo.url = req.url;
    errorInfo.userId = req.userId || 'anonymous';
  }
  
  logger.error('Error occurred', errorInfo);
};

// Export logger with helper methods
logger.logRequest = logRequest;
logger.logResponse = logResponse;
logger.logError = logError;

module.exports = logger;
