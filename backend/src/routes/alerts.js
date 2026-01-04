/**
 * Alerts Routes
 * API endpoints for managing pollution alerts
 */

const express = require('express');
const { authenticate, authorize, ROLES } = require('../middleware/auth');
const { validateCreateAlert, validateAlertId } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * @route   GET /api/v1/alerts
 * @desc    Get all active alerts
 * @access  Public
 */
router.get('/', asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { active = 'true', severity, ward_id, limit = 50, offset = 0 } = req.query;

  let query = `
    SELECT a.*, w.ward_name
    FROM alerts a
    LEFT JOIN wards w ON a.ward_id = w.ward_id
    WHERE 1=1
  `;

  const params = [];
  let paramIndex = 1;

  if (active === 'true') {
    query += ` AND a.is_active = true`;
  }

  if (severity) {
    query += ` AND a.severity = $${paramIndex}`;
    params.push(severity);
    paramIndex++;
  }

  if (ward_id) {
    query += ` AND a.ward_id = $${paramIndex}`;
    params.push(ward_id);
    paramIndex++;
  }

  query += ` ORDER BY 
    CASE a.severity 
      WHEN 'critical' THEN 1 
      WHEN 'high' THEN 2 
      WHEN 'medium' THEN 3 
      WHEN 'low' THEN 4 
    END,
    a.created_at DESC
  `;

  query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  params.push(parseInt(limit), parseInt(offset));

  const result = await pool.query(query, params);

  // Get total count
  let countQuery = `SELECT COUNT(*) FROM alerts WHERE 1=1`;
  if (active === 'true') {
    countQuery += ` AND is_active = true`;
  }
  const countResult = await pool.query(countQuery);
  const total = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: {
      alerts: result.rows.map(alert => ({
        id: alert.id,
        wardId: alert.ward_id,
        wardName: alert.ward_name,
        type: alert.alert_type,
        severity: alert.severity,
        message: alert.message,
        thresholdValue: parseFloat(alert.threshold_value) || null,
        currentValue: parseFloat(alert.current_value) || null,
        isActive: alert.is_active,
        createdAt: alert.created_at,
        expiresAt: alert.expires_at
      })),
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total
      }
    }
  });
}));

/**
 * @route   GET /api/v1/alerts/summary
 * @desc    Get alert summary statistics
 * @access  Public
 */
router.get('/summary', asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;

  // Get counts by severity
  const severityResult = await pool.query(`
    SELECT severity, COUNT(*) as count
    FROM alerts
    WHERE is_active = true
    GROUP BY severity
  `);

  // Get recent alerts
  const recentResult = await pool.query(`
    SELECT COUNT(*) as count
    FROM alerts
    WHERE is_active = true
    AND created_at >= NOW() - INTERVAL '24 hours'
  `);

  // Get alerts by ward
  const wardResult = await pool.query(`
    SELECT ward_id, COUNT(*) as count
    FROM alerts
    WHERE is_active = true
    GROUP BY ward_id
    ORDER BY count DESC
    LIMIT 5
  `);

  const severityCounts = {};
  severityResult.rows.forEach(row => {
    severityCounts[row.severity] = parseInt(row.count);
  });

  res.json({
    success: true,
    data: {
      totalActive: severityResult.rows.reduce((sum, r) => sum + parseInt(r.count), 0),
      last24Hours: parseInt(recentResult.rows[0].count),
      bySeverity: severityCounts,
      topAffectedWards: wardResult.rows.map(r => ({
        wardId: r.ward_id,
        alertCount: parseInt(r.count)
      }))
    }
  });
}));

/**
 * @route   POST /api/v1/alerts
 * @desc    Create a new alert
 * @access  Private (Admin/Editor)
 */
router.post('/', authenticate, authorize(ROLES.ADMIN, ROLES.EDITOR), validateCreateAlert, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { ward_id, alert_type, severity, message, threshold_value, current_value } = req.body;

  const result = await pool.query(`
    INSERT INTO alerts (ward_id, alert_type, severity, message, threshold_value, current_value)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `, [ward_id, alert_type, severity, message, threshold_value, current_value]);

  const alert = result.rows[0];

  logger.info(`New alert created: ${alert_type} (${severity}) for ward ${ward_id} by ${req.user.email}`);

  res.status(201).json({
    success: true,
    message: 'Alert created successfully',
    data: {
      id: alert.id,
      wardId: alert.ward_id,
      type: alert.alert_type,
      severity: alert.severity,
      message: alert.message,
      createdAt: alert.created_at
    }
  });
}));

/**
 * @route   PUT /api/v1/alerts/:id
 * @desc    Update an alert
 * @access  Private (Admin/Editor)
 */
router.put('/:id', authenticate, authorize(ROLES.ADMIN, ROLES.EDITOR), validateAlertId, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { id } = req.params;
  const { alert_type, severity, message, is_active } = req.body;

  const result = await pool.query(`
    UPDATE alerts
    SET alert_type = COALESCE($1, alert_type),
        severity = COALESCE($2, severity),
        message = COALESCE($3, message),
        is_active = COALESCE($4, is_active),
        updated_at = NOW()
    WHERE id = $5
    RETURNING *
  `, [alert_type, severity, message, is_active, id]);

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Alert not found',
      code: 'NOT_FOUND'
    });
  }

  const alert = result.rows[0];

  res.json({
    success: true,
    message: 'Alert updated successfully',
    data: {
      id: alert.id,
      wardId: alert.ward_id,
      type: alert.alert_type,
      severity: alert.severity,
      message: alert.message,
      isActive: alert.is_active,
      updatedAt: alert.updated_at
    }
  });
}));

/**
 * @route   PUT /api/v1/alerts/:id/acknowledge
 * @desc    Acknowledge an alert
 * @access  Private (Admin/Editor)
 */
router.put('/:id/acknowledge', authenticate, authorize(ROLES.ADMIN, ROLES.EDITOR), validateAlertId, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { id } = req.params;

  const result = await pool.query(`
    UPDATE alerts
    SET is_active = false,
        acknowledged_at = NOW(),
        acknowledged_by = $1,
        updated_at = NOW()
    WHERE id = $2
    RETURNING *
  `, [req.user.id, id]);

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Alert not found',
      code: 'NOT_FOUND'
    });
  }

  logger.info(`Alert ${id} acknowledged by ${req.user.email}`);

  res.json({
    success: true,
    message: 'Alert acknowledged successfully',
    data: {
      id: result.rows[0].id,
      acknowledgedAt: result.rows[0].acknowledged_at
    }
  });
}));

/**
 * @route   DELETE /api/v1/alerts/:id
 * @desc    Delete an alert
 * @access  Private (Admin only)
 */
router.delete('/:id', authenticate, authorize(ROLES.ADMIN), validateAlertId, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { id } = req.params;

  const result = await pool.query('DELETE FROM alerts WHERE id = $1 RETURNING id', [id]);

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Alert not found',
      code: 'NOT_FOUND'
    });
  }

  logger.info(`Alert ${id} deleted by ${req.user.email}`);

  res.json({
    success: true,
    message: 'Alert deleted successfully'
  });
}));

/**
 * @route   POST /api/v1/alerts/generate
 * @desc    Auto-generate alerts based on threshold violations
 * @access  Private (System)
 */
router.post('/generate', authenticate, authorize(ROLES.ADMIN), asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;

  // Get wards with high AQI
  const highAqiResult = await pool.query(`
    SELECT DISTINCT ON (ward_id) 
      ward_id,
      avg_aqi,
      aqi_category
    FROM ward_pollution_summary
    WHERE avg_aqi > 200
    ORDER BY ward_id, timestamp DESC
  `);

  const alertsCreated = [];

  for (const ward of highAqiResult.rows) {
    const aqi = parseFloat(ward.avg_aqi);
    
    // Check if there's already an active high AQI alert for this ward
    const existingAlert = await pool.query(`
      SELECT id FROM alerts
      WHERE ward_id = $1
      AND alert_type = 'High AQI'
      AND is_active = true
    `, [ward.ward_id]);

    if (existingAlert.rows.length === 0) {
      let severity, message;
      
      if (aqi >= 400) {
        severity = 'critical';
        message = `Severe air quality in ${ward.ward_id} - AQI ${Math.round(aqi)}. Take immediate precautions.`;
      } else if (aqi >= 300) {
        severity = 'high';
        message = `Very Poor air quality in ${ward.ward_id} - AQI ${Math.round(aqi)}. Avoid outdoor activities.`;
      } else {
        severity = 'medium';
        message = `Poor air quality in ${ward.ward_id} - AQI ${Math.round(aqi)}. Sensitive groups should take caution.`;
      }

      const result = await pool.query(`
        INSERT INTO alerts (ward_id, alert_type, severity, message, current_value)
        VALUES ($1, 'High AQI', $2, $3, $4)
        RETURNING *
      `, [ward.ward_id, severity, message, aqi]);

      alertsCreated.push({
        wardId: ward.ward_id,
        alertId: result.rows[0].id,
        severity
      });
    }
  }

  logger.info(`Auto-generated ${alertsCreated.length} high AQI alerts`);

  res.json({
    success: true,
    message: `Generated ${alertsCreated.length} new alerts`,
    data: {
      alertsCreated
    }
  });
}));

module.exports = router;

