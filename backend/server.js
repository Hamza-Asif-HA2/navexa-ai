/**
 * NavexaAI Backend Server
 * Main entry point for the application
 */

require('dotenv').config();

const app = require('./src/app');
const { connectDB } = require('./src/config/database');
const logger = require('./src/utils/logger');

// Server configuration
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

// Graceful shutdown handler
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received. Starting graceful shutdown...`);
  
  // Close server
  if (server) {
    server.close(() => {
      logger.info('HTTP server closed');
    });
  }
  
  // Close database connection
  const mongoose = require('mongoose');
  await mongoose.connection.close();
  logger.info('Database connection closed');
  
  process.exit(0);
};

// Start server
let server;

const startServer = async () => {
  try {
    // Connect to database
    await connectDB();
    
    // Start HTTP server
    server = app.listen(PORT, HOST, () => {
      logger.info(`
╔═══════════════════════════════════════════════════════╗
║                    NavexaAI Server                    ║
╠═══════════════════════════════════════════════════════╣
║  Status:      Running                                 ║
║  Environment: ${(process.env.NODE_ENV || 'development').padEnd(40)}║
║  Host:        ${HOST.padEnd(40)}║
║  Port:        ${String(PORT).padEnd(40)}║
║  API:         http://${HOST}:${PORT}/api${' '.repeat(26 - String(PORT).length)}║
║  Health:      http://${HOST}:${PORT}/health${' '.repeat(21 - String(PORT).length)}║
╚═══════════════════════════════════════════════════════╝
      `);
    });
    
    // Handle server errors
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        logger.error(`Port ${PORT} is already in use`);
      } else {
        logger.error('Server error:', error);
      }
      process.exit(1);
    });
    
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Register shutdown handlers
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start the server
startServer();
