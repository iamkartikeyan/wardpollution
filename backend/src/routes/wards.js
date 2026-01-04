/**
 * Wards Routes
 * API endpoints for ward pollution data
 */

const express = require('express');
const { authenticate, optionalAuth, authorize, ROLES } = require('../middleware/auth');
const { validateWardId, validateWardQuery } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');
const PollutionService = require('../services/pollutionService');
const WeatherService = require('../services/weatherService');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * @route   GET /api/v1/wards
 * @desc    Get all wards with pollution data
 * @access  Public
 */
router.get('/', validateWardQuery, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { page = 1, limit = 50, sort = 'updated_at', order = 'desc', category } = req.query;
  const offset = (page - 1) * limit;

  // Build query
  let query = `
    SELECT DISTINCT ON (w.ward_id) 
      w.ward_id,
      w.ward_name,
      w.center_lat,
      w.center_lon,
      w.population,
      w.area_km2,
      s.avg_pm25,
      s.avg_pm10,
      s.avg_aqi,
      s.dominant_pollutant,
      s.aqi_category,
      s.aqi_color,
      s.health_advisory,
      s.temperature,
      s.humidity,
      s.wind_speed,
      s.timestamp
    FROM wards w
    LEFT JOIN LATERAL (
      SELECT * FROM ward_pollution_summary
      WHERE ward_id = w.ward_id
      ORDER BY timestamp DESC
      LIMIT 1
    ) s ON true
    WHERE w.is_active = true
  `;

  // Add category filter
  if (category) {
    query += ` AND s.aqi_category = $1`;
  }

  // Add sorting
  const sortColumn = sort === 'name' ? 'w.ward_name' : 
                     sort === 'aqi' ? 's.avg_aqi' : 
                     sort === 'pm25' ? 's.avg_pm25' : 's.timestamp';
  const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
  query += ` ORDER BY ${sortColumn} ${sortOrder}`;

  // Add pagination
  query += ` LIMIT $${category ? 2 : 1} OFFSET $${category ? 3 : 2}`;

  const params = category ? [category, parseInt(limit), parseInt(offset)] : [parseInt(limit), parseInt(offset)];

  const result = await pool.query(query, params);

  // Get total count
  const countQuery = `SELECT COUNT(*) FROM wards WHERE is_active = true`;
  const countResult = await pool.query(countQuery);
  const total = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: {
      wards: result.rows.map(ward => ({
        id: ward.ward_id,
        name: ward.ward_name,
        location: {
          lat: parseFloat(ward.center_lat),
          lon: parseFloat(ward.center_lon)
        },
        population: ward.population,
        area_km2: parseFloat(ward.area_km2),
        pollution: {
          pm25: parseFloat(ward.avg_pm25) || null,
          pm10: parseFloat(ward.avg_pm10) || null,
          aqi: parseFloat(ward.avg_aqi) || null,
          dominantPollutant: ward.dominant_pollutant,
          category: ward.aqi_category,
          color: ward.aqi_color,
          healthAdvisory: ward.health_advisory
        },
        weather: {
          temperature: parseFloat(ward.temperature) || null,
          humidity: parseFloat(ward.humidity) || null,
          windSpeed: parseFloat(ward.wind_speed) || null
        },
        lastUpdated: ward.timestamp
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

/**
 * @route   GET /api/v1/wards/:id
 * @desc    Get specific ward details
 * @access  Public
 */
router.get('/:id', validateWardId, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { id } = req.params;

  // Get ward info
  const wardResult = await pool.query(
    'SELECT * FROM wards WHERE ward_id = $1 AND is_active = true',
    [id]
  );

  if (wardResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Ward not found',
      code: 'NOT_FOUND'
    });
  }

  const ward = wardResult.rows[0];

  // Get latest pollution summary
  const summaryResult = await pool.query(
    'SELECT * FROM ward_pollution_summary WHERE ward_id = $1 ORDER BY timestamp DESC LIMIT 1',
    [id]
  );

  // Get pollution sources
  const sourcesResult = await pool.query(
    'SELECT * FROM pollution_sources WHERE ward_id = $1 ORDER BY contribution_percent DESC',
    [id]
  );

  // Get weather impact
  let weatherImpact = null;
  if (summaryResult.rows.length > 0 && summaryResult.rows[0].wind_speed) {
    weatherImpact = WeatherService.getWeatherImpact({
      windSpeed: parseFloat(summaryResult.rows[0].wind_speed),
      humidity: parseFloat(summaryResult.rows[0].humidity),
      temperature: parseFloat(summaryResult.rows[0].temperature)
    });
  }

  res.json({
    success: true,
    data: {
      id: ward.ward_id,
      name: ward.ward_name,
      location: {
        lat: parseFloat(ward.center_lat),
        lon: parseFloat(ward.center_lon)
      },
      population: ward.population,
      area_km2: parseFloat(ward.area_km2),
      pollution: summaryResult.rows.length > 0 ? {
        pm25: parseFloat(summaryResult.rows[0].avg_pm25) || null,
        pm10: parseFloat(summaryResult.rows[0].avg_pm10) || null,
        no2: parseFloat(summaryResult.rows[0].avg_no2) || null,
        co: parseFloat(summaryResult.rows[0].avg_co) || null,
        o3: parseFloat(summaryResult.rows[0].avg_o3) || null,
        aqi: parseFloat(summaryResult.rows[0].avg_aqi) || null,
        dominantPollutant: summaryResult.rows[0].dominant_pollutant,
        category: summaryResult.rows[0].aqi_category,
        color: summaryResult.rows[0].aqi_color,
        healthAdvisory: summaryResult.rows[0].health_advisory
      } : null,
      weather: summaryResult.rows.length > 0 ? {
        temperature: parseFloat(summaryResult.rows[0].temperature) || null,
        humidity: parseFloat(summaryResult.rows[0].humidity) || null,
        windSpeed: parseFloat(summaryResult.rows[0].wind_speed) || null,
        windDirection: parseFloat(summaryResult.rows[0].wind_direction) || null
      } : null,
      pollutionSources: sourcesResult.rows.map(s => ({
        type: s.source_type,
        contribution: parseFloat(s.contribution_percent)
      })),
      weatherImpact,
      lastUpdated: summaryResult.rows[0]?.timestamp
    }
  });
}));

/**
 * @route   GET /api/v1/wards/:id/history
 * @desc    Get ward pollution history
 * @access  Public
 */
router.get('/:id/history', validateWardId, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { id } = req.params;
  const { days = 7, interval = 'hour' } = req.query;

  // Validate ward exists
  const wardResult = await pool.query(
    'SELECT * FROM wards WHERE ward_id = $1 AND is_active = true',
    [id]
  );

  if (wardResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Ward not found',
      code: 'NOT_FOUND'
    });
  }

  // Get history data
  const history = await PollutionService.getWardHistory(pool, id, parseInt(days));

  res.json({
    success: true,
    data: {
      wardId: id,
      wardName: wardResult.rows[0].ward_name,
      period: `${days} days`,
      interval,
      history: history.map(record => ({
        timestamp: record.timestamp,
        pm25: parseFloat(record.avg_pm25) || null,
        pm10: parseFloat(record.avg_pm10) || null,
        aqi: parseFloat(record.avg_aqi) || null,
        dominantPollutant: record.dominant_pollutant,
        category: record.aqi_category,
        color: record.aqi_color,
        temperature: parseFloat(record.temperature) || null,
        humidity: parseFloat(record.humidity) || null,
        windSpeed: parseFloat(record.wind_speed) || null
      }))
    }
  });
}));

/**
 * @route   GET /api/v1/wards/:id/pollution
 * @desc    Get detailed pollution data for a ward
 * @access  Public
 */
router.get('/:id/pollution', validateWardId, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { id } = req.params;

  // Get ward details with pollution
  const wardResult = await pool.query(
    `SELECT w.*, 
      s.avg_pm25, s.avg_pm10, s.avg_no2, s.avg_co, s.avg_o3,
      s.avg_aqi, s.dominant_pollutant, s.aqi_category, s.aqi_color
    FROM wards w
    LEFT JOIN LATERAL (
      SELECT * FROM ward_pollution_summary
      WHERE ward_id = w.ward_id
      ORDER BY timestamp DESC
      LIMIT 1
    ) s ON true
    WHERE w.ward_id = $1 AND w.is_active = true`,
    [id]
  );

  if (wardResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Ward not found',
      code: 'NOT_FOUND'
    });
  }

  const ward = wardResult.rows[0];

  res.json({
    success: true,
    data: {
      wardId: ward.ward_id,
      wardName: ward.ward_name,
      location: {
        lat: parseFloat(ward.center_lat),
        lon: parseFloat(ward.center_lon)
      },
      currentPollution: {
        pm25: {
          value: parseFloat(ward.avg_pm25) || null,
          unit: 'μg/m³'
        },
        pm10: {
          value: parseFloat(ward.avg_pm10) || null,
          unit: 'μg/m³'
        },
        no2: {
          value: parseFloat(ward.avg_no2) || null,
          unit: 'μg/m³'
        },
        co: {
          value: parseFloat(ward.avg_co) || null,
          unit: 'mg/m³'
        },
        o3: {
          value: parseFloat(ward.avg_o3) || null,
          unit: 'μg/m³'
        }
      },
      aqi: {
        value: parseFloat(ward.avg_aqi) || null,
        category: ward.aqi_category,
        dominantPollutant: ward.dominant_pollutant,
        color: ward.aqi_color
      }
    }
  });
}));

/**
 * @route   POST /api/v1/wards/:id/refresh
 * @desc    Force refresh pollution data for a ward
 * @access  Private (Admin/Editor)
 */
router.post('/:id/refresh', authenticate, authorize(ROLES.ADMIN, ROLES.EDITOR), validateWardId, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { id } = req.params;

  // Get ward info
  const wardResult = await pool.query(
    'SELECT * FROM wards WHERE ward_id = $1 AND is_active = true',
    [id]
  );

  if (wardResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Ward not found',
      code: 'NOT_FOUND'
    });
  }

  const ward = wardResult.rows[0];

  // Fetch fresh pollution data
  const pollutionData = await PollutionService.fetchPollutionData(
    parseFloat(ward.center_lat),
    parseFloat(ward.center_lon)
  );

  // Fetch weather data
  const weatherData = await WeatherService.fetchWeather(
    parseFloat(ward.center_lat),
    parseFloat(ward.center_lon)
  );

  // Store new reading
  await pool.query(`
    INSERT INTO ward_pollution_summary 
    (ward_id, avg_pm25, avg_pm10, avg_aqi, dominant_pollutant, aqi_category, aqi_color, 
     health_advisory, temperature, humidity, wind_speed)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
  `, [
    ward.ward_id,
    pollutionData.pollutants.pm25 || null,
    pollutionData.pollutants.pm10 || null,
    pollutionData.aqi,
    pollutionData.dominantPollutant,
    pollutionData.category,
    pollutionData.color,
    pollutionData.healthAdvisory,
    weatherData.temperature,
    weatherData.humidity,
    weatherData.windSpeed
  ]);

  logger.info(`Manual refresh triggered for ward: ${ward.ward_name} by user: ${req.user.email}`);

  res.json({
    success: true,
    message: 'Pollution data refreshed successfully',
    data: {
      wardId: ward.ward_id,
      pollution: pollutionData,
      weather: weatherData
    }
  });
}));

module.exports = router;

