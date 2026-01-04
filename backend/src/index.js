/**
 * WardWise Pollution Dashboard - Backend Entry Point
 * 
 * Production-ready Node.js/Express API for real-time pollution monitoring
 * with PostgreSQL/PostGIS spatial database
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Pool } = require('pg');
const cron = require('node-cron');

const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');
const { testConnection } = require('./config/database');

// Import routes
const authRoutes = require('./routes/auth');
const wardsRoutes = require('./routes/wards');
const cityRoutes = require('./routes/city');
const alertsRoutes = require('./routes/alerts');
const reportsRoutes = require('./routes/reports');
const realtimeRoutes = require('./routes/realtime');
const analyticsRoutes = require('./routes/analytics');

// Import services
const PollutionService = require('./services/pollutionService');
const WeatherService = require('./services/weatherService');

const app = express();
const PORT = process.env.PORT || 5000;

// Database connection pool
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'pollution_dashboard',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: process.env.DB_POOL_SIZE || 10,
  idleTimeoutMillis: process.env.DB_IDLE_TIMEOUT || 30000
});

// Make pool available to routes
app.locals.pool = pool;

// Trust proxy for rate limiting behind reverse proxy
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  methods: (process.env.CORS_METHODS || 'GET,POST,PUT,DELETE,OPTIONS').split(','),
  credentials: true
}));

// Rate limiting - increased for real-time updates
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 1 * 60 * 1000, // 1 minute
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 200, // 200 requests per minute
  message: {
    success: false,
    message: 'Too many requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info({
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip
    });
  });
  next();
});

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const dbStatus = await testConnection(pool);
    res.json({
      success: true,
      message: 'Server is healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: dbStatus ? 'connected' : 'disconnected',
        uptime: process.uptime()
      }
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'Service unhealthy',
      error: error.message
    });
  }
});

// API version info
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'WardWise Pollution Dashboard API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/v1/auth',
      wards: '/api/v1/wards',
      city: '/api/v1/city',
      alerts: '/api/v1/alerts',
      reports: '/api/v1/reports',
      realtime: '/api/v1/realtime',
      analytics: '/api/v1/analytics'
    },
    documentation: '/api/v1/docs'
  });
});

// Mount API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/wards', wardsRoutes);
app.use('/api/v1/city', cityRoutes);
app.use('/api/v1/alerts', alertsRoutes);
app.use('/api/v1/reports', reportsRoutes);
app.use('/api/v1/realtime', realtimeRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    path: req.path
  });
});

// Global error handler
app.use(errorHandler);

// CRON JOBS - UPDATED FOR REAL-TIME UPDATES

// Schedule data fetch every 5 minutes (instead of hourly)
// This keeps the database updated with recent data
const dataFetchCron = process.env.DATA_FETCH_CRON || '*/5 * * * *';
cron.schedule(dataFetchCron, async () => {
  logger.info('🔄 [CRON] Starting scheduled pollution data fetch...');
  try {
    await PollutionService.fetchAndStoreAllWards(pool);
    logger.info('✅ [CRON] Scheduled data fetch completed');
  } catch (error) {
    logger.error('[CRON] Scheduled data fetch failed:', error);
  }
});

// Schedule weather data update every 15 minutes
cron.schedule('*/15 * * * *', async () => {
  logger.info('🔄 [CRON] Starting weather data update...');
  try {
    await WeatherService.updateAllWardsWeather(pool);
    logger.info('✅ [CRON] Weather update completed');
  } catch (error) {
    logger.error('[CRON] Weather update failed:', error);
  }
});

// Cleanup old data every hour
cron.schedule('0 * * * *', async () => {
  logger.info('🔄 [CRON] Running cleanup tasks...');
  try {
    // Clean old pollution data (keep last 7 days)
    await pool.query(`
      DELETE FROM ward_pollution_summary 
      WHERE timestamp < NOW() - INTERVAL '7 days'
    `);
    logger.info('✅ [CRON] Cleanup completed');
  } catch (error) {
    logger.error('[CRON] Cleanup failed:', error);
  }
});

// Start server
const startServer = async () => {
  try {
    // Test database connection
    const connected = await testConnection(pool);
    if (!connected) {
      logger.warn('Database connection failed - running in demo mode');
    } else {
      logger.info('Database connection successful');
    }

    // Run initial data fetch
    logger.info('🔄 Running initial data fetch...');
    try {
      await PollutionService.fetchAndStoreAllWards(pool);
      logger.info('✅ Initial data fetch completed');
    } catch (error) {
      logger.warn('Initial data fetch skipped:', error.message);
    }

    // Start listening
    app.listen(PORT, () => {
      logger.info(`🚀 WardWise API Server running on port ${PORT}`);
      logger.info(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
      logger.info(`🔗 API URL: http://localhost:${PORT}/api/v1`);
      logger.info(`📊 Data updates every 5 minutes`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received. Shutting down gracefully...');
  await pool.end();
  process.exit(0);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

startServer();

module.exports = app;

