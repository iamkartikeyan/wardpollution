/**
 * City Routes
 * City-wide pollution summary and statistics
 */

const express = require('express');
const { asyncHandler } = require('../middleware/errorHandler');
const { getAQIActions } = require('../utils/aqiCalculator');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * @route   GET /api/v1/city/summary
 * @desc    Get city-wide pollution summary
 * @access  Public
 */
router.get('/summary', asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;

  // Get latest data for all wards
  const result = await pool.query(`
    SELECT DISTINCT ON (ward_id) 
      ward_id,
      ward_name,
      avg_pm25,
      avg_pm10,
      avg_aqi,
      dominant_pollutant,
      aqi_category,
      aqi_color,
      timestamp
    FROM ward_pollution_summary
    ORDER BY ward_id, timestamp DESC
  `);

  const wards = result.rows;

  // Calculate city-wide statistics
  const validAqi = wards.filter(w => w.avg_aqi !== null);
  
  if (validAqi.length === 0) {
    return res.json({
      success: true,
      data: {
        cityAqi: null,
        totalWards: 0,
        message: 'No pollution data available'
      }
    });
  }

  const aqiValues = validAqi.map(w => parseFloat(w.avg_aqi));
  const avgAqi = aqiValues.reduce((sum, val) => sum + val, 0) / aqiValues.length;
  const maxAqi = Math.max(...aqiValues);
  const minAqi = Math.min(...aqiValues);

  // Count wards by category
  const categoryCounts = {};
  wards.forEach(ward => {
    const cat = ward.aqi_category || 'Unknown';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });

  // Find most and least polluted wards
  const mostPolluted = wards.reduce((max, ward) => 
    (parseFloat(ward.avg_aqi) || 0) > (parseFloat(max.avg_aqi) || 0) ? ward : max
  );

  const cleanest = wards.reduce((min, ward) => 
    (parseFloat(ward.avg_aqi) || Infinity) < (parseFloat(min.avg_aqi) || Infinity) ? ward : min
  );

  // Calculate AQI trend (simple comparison with yesterday's average)
  const yesterdayResult = await pool.query(`
    SELECT AVG(avg_aqi) as avg_aqi
    FROM ward_pollution_summary
    WHERE timestamp >= NOW() - INTERVAL '48 hours'
    AND timestamp < NOW() - INTERVAL '24 hours'
  `);
  
  const yesterdayAqi = parseFloat(yesterdayResult.rows[0]?.avg_aqi);
  const trend = yesterdayAqi ? {
    direction: avgAqi > yesterdayAqi ? 'up' : avgAqi < yesterdayAqi ? 'down' : 'stable',
    change: Math.round(Math.abs(avgAqi - yesterdayAqi)),
    percentChange: Math.round((Math.abs(avgAqi - yesterdayAqi) / yesterdayAqi) * 100)
  } : null;

  // Get overall category
  let overallCategory = 'Good';
  if (avgAqi > 400) overallCategory = 'Severe';
  else if (avgAqi > 300) overallCategory = 'Very Poor';
  else if (avgAqi > 200) overallCategory = 'Poor';
  else if (avgAqi > 100) overallCategory = 'Moderate';
  else if (avgAqi > 50) overallCategory = 'Satisfactory';

  // Get health actions
  const healthActions = getAQIActions(Math.round(avgAqi));

  res.json({
    success: true,
    data: {
      cityAqi: Math.round(avgAqi),
      cityAqiCategory: overallCategory,
      cityAqiColor: overallCategory === 'Good' ? '#00e400' : 
                    overallCategory === 'Satisfactory' ? '#92d050' :
                    overallCategory === 'Moderate' ? '#ffff00' :
                    overallCategory === 'Poor' ? '#ff7e00' :
                    overallCategory === 'Very Poor' ? '#ff0000' : '#8f3f97',
      statistics: {
        totalWards: wards.length,
        avgAqi: Math.round(avgAqi),
        maxAqi: Math.round(maxAqi),
        minAqi: Math.round(minAqi),
        trend
      },
      categoryBreakdown: categoryCounts,
      mostPollutedWard: {
        id: mostPolluted.ward_id,
        name: mostPolluted.ward_name,
        aqi: Math.round(parseFloat(mostPolluted.avg_aqi) || 0),
        category: mostPolluted.aqi_category
      },
      cleanestWard: {
        id: cleanest.ward_id,
        name: cleanest.ward_name,
        aqi: Math.round(parseFloat(cleanest.avg_aqi) || 0),
        category: cleanest.aqi_category
      },
      healthAdvisory: {
        actions: healthActions,
        timestamp: new Date().toISOString()
      },
      lastUpdated: wards[0]?.timestamp
    }
  });
}));

/**
 * @route   GET /api/v1/city/aqi
 * @desc    Get simplified city AQI
 * @access  Public
 */
router.get('/aqi', asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;

  const result = await pool.query(`
    SELECT AVG(avg_aqi) as avg_aqi, 
           MAX(avg_aqi) as max_aqi,
           MIN(avg_aqi) as min_aqi
    FROM (
      SELECT DISTINCT ON (ward_id) avg_aqi
      FROM ward_pollution_summary
      ORDER BY ward_id, timestamp DESC
    ) latest
  `);

  const data = result.rows[0];
  const avgAqi = parseFloat(data.avg_aqi) || 0;

  res.json({
    success: true,
    data: {
      aqi: Math.round(avgAqi),
      category: avgAqi <= 50 ? 'Good' : 
                avgAqi <= 100 ? 'Satisfactory' :
                avgAqi <= 200 ? 'Moderate' :
                avgAqi <= 300 ? 'Poor' :
                avgAqi <= 400 ? 'Very Poor' : 'Severe',
      max: Math.round(parseFloat(data.max_aqi) || 0),
      min: Math.round(parseFloat(data.min_aqi) || 0),
      timestamp: new Date().toISOString()
    }
  });
}));

/**
 * @route   GET /api/v1/city/compare
 * @desc    Compare pollution between wards
 * @access  Public
 */
router.get('/compare', asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { wards: wardIds } = req.query;

  if (!wardIds) {
    return res.status(400).json({
      success: false,
      message: 'Ward IDs required',
      code: 'MISSING_WARDS'
    });
  }

  const ids = wardIds.split(',').map(id => id.trim());

  const result = await pool.query(`
    SELECT DISTINCT ON (ward_id) 
      ward_id,
      ward_name,
      avg_pm25,
      avg_pm10,
      avg_aqi,
      aqi_category,
      aqi_color
    FROM ward_pollution_summary
    WHERE ward_id = ANY($1)
    ORDER BY ward_id, timestamp DESC
  `, [ids]);

  res.json({
    success: true,
    data: {
      wards: result.rows.map(ward => ({
        id: ward.ward_id,
        name: ward.ward_name,
        pm25: parseFloat(ward.avg_pm25) || null,
        pm10: parseFloat(ward.avg_pm10) || null,
        aqi: parseFloat(ward.avg_aqi) || null,
        category: ward.aqi_category
      }))
    }
  });
}));

/**
 * @route   GET /api/v1/city/top-polluted
 * @desc    Get top N most polluted wards
 * @access  Public
 */
router.get('/top-polluted', asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { limit = 5 } = req.query;

  const result = await pool.query(`
    SELECT DISTINCT ON (ward_id) 
      ward_id,
      ward_name,
      avg_pm25,
      avg_pm10,
      avg_aqi,
      aqi_category,
      aqi_color,
      dominant_pollutant
    FROM ward_pollution_summary
    WHERE avg_aqi IS NOT NULL
    ORDER BY ward_id, avg_aqi DESC
    LIMIT $1
  `, [parseInt(limit)]);

  res.json({
    success: true,
    data: {
      wards: result.rows.map(ward => ({
        id: ward.ward_id,
        name: ward.ward_name,
        pm25: parseFloat(ward.avg_pm25),
        pm10: parseFloat(ward.avg_pm10),
        aqi: Math.round(parseFloat(ward.avg_aqi)),
        category: ward.aqi_category,
        color: ward.aqi_color,
        dominantPollutant: ward.dominant_pollutant
      }))
    }
  });
}));

/**
 * @route   GET /api/v1/city/cleanest
 * @desc    Get top N cleanest wards
 * @access  Public
 */
router.get('/cleanest', asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { limit = 5 } = req.query;

  const result = await pool.query(`
    SELECT DISTINCT ON (ward_id) 
      ward_id,
      ward_name,
      avg_pm25,
      avg_pm10,
      avg_aqi,
      aqi_category,
      aqi_color
    FROM ward_pollution_summary
    WHERE avg_aqi IS NOT NULL
    ORDER BY ward_id, avg_aqi ASC
    LIMIT $1
  `, [parseInt(limit)]);

  res.json({
    success: true,
    data: {
      wards: result.rows.map(ward => ({
        id: ward.ward_id,
        name: ward.ward_name,
        pm25: parseFloat(ward.avg_pm25),
        pm10: parseFloat(ward.avg_pm10),
        aqi: Math.round(parseFloat(ward.avg_aqi)),
        category: ward.aqi_category,
        color: ward.aqi_color
      }))
    }
  });
}));

/**
 * @route   GET /api/v1/city/averages
 * @desc    Get hourly/daily average pollution data
 * @access  Public
 */
router.get('/averages', asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { period = '24h' } = req.query;

  let interval;
  let groupFormat;

  switch (period) {
    case '7d':
      interval = '7 days';
      groupFormat = 'DATE_TRUNC(\'day\', timestamp)';
      break;
    case '24h':
    default:
      interval = '24 hours';
      groupFormat = 'DATE_TRUNC(\'hour\', timestamp)';
  }

  const result = await pool.query(`
    SELECT 
      ${groupFormat} as period,
      AVG(avg_pm25) as avg_pm25,
      AVG(avg_pm10) as avg_pm10,
      AVG(avg_aqi) as avg_aqi
    FROM ward_pollution_summary
    WHERE timestamp >= NOW() - INTERVAL '${interval}'
    GROUP BY ${groupFormat}
    ORDER BY period ASC
  `);

  res.json({
    success: true,
    data: {
      period,
      averages: result.rows.map(row => ({
        period: row.period,
        pm25: parseFloat(row.avg_pm25) || null,
        pm10: parseFloat(row.avg_pm10) || null,
        aqi: Math.round(parseFloat(row.avg_aqi)) || null
      }))
    }
  });
}));

module.exports = router;

