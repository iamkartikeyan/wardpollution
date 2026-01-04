/**
 * Reports Routes
 * API endpoints for user-submitted pollution reports
 */

const express = require('express');
const { authenticate, optionalAuth, authorize, ROLES } = require('../middleware/auth');
const { validateCreateReport, validateReportId } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * @route   GET /api/v1/reports
 * @desc    Get pollution reports
 * @access  Public
 */
router.get('/', asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { status, severity, report_type, ward_id, limit = 20, offset = 0 } = req.query;

  let query = `
    SELECT r.*, w.ward_name, u.first_name, u.last_name
    FROM reports r
    LEFT JOIN wards w ON r.ward_id = w.ward_id
    LEFT JOIN users u ON r.submitted_by = u.id
    WHERE 1=1
  `;

  const params = [];
  let paramIndex = 1;

  if (status) {
    query += ` AND r.status = $${paramIndex}`;
    params.push(status);
    paramIndex++;
  }

  if (severity) {
    query += ` AND r.severity = $${paramIndex}`;
    params.push(severity);
    paramIndex++;
  }

  if (report_type) {
    query += ` AND r.report_type = $${paramIndex}`;
    params.push(report_type);
    paramIndex++;
  }

  if (ward_id) {
    query += ` AND r.ward_id = $${paramIndex}`;
    params.push(ward_id);
    paramIndex++;
  }

  query += ` ORDER BY r.created_at DESC`;
  query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  params.push(parseInt(limit), parseInt(offset));

  const result = await pool.query(query, params);

  // Get total count
  let countQuery = `SELECT COUNT(*) FROM reports WHERE 1=1`;
  if (status) countQuery += ` AND status = '${status}'`;
  const countResult = await pool.query(countQuery);
  const total = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: {
      reports: result.rows.map(report => ({
        id: report.id,
        type: report.report_type,
        description: report.description,
        location: {
          lat: parseFloat(report.latitude),
          lon: parseFloat(report.longitude)
        },
        wardId: report.ward_id,
        wardName: report.ward_name,
        severity: report.severity,
        status: report.status,
        submittedBy: report.submitted_by ? {
          name: `${report.first_name || ''} ${report.last_name || ''}`.trim() || 'Anonymous'
        } : null,
        locationDetails: report.location_details,
        images: report.images,
        isVerified: report.is_verified,
        createdAt: report.created_at,
        updatedAt: report.updated_at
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
 * @route   GET /api/v1/reports/:id
 * @desc    Get single report details
 * @access  Public
 */
router.get('/:id', validateReportId, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { id } = req.params;

  const result = await pool.query(`
    SELECT r.*, w.ward_name, u.first_name, u.last_name
    FROM reports r
    LEFT JOIN wards w ON r.ward_id = w.ward_id
    LEFT JOIN users u ON r.submitted_by = u.id
    WHERE r.id = $1
  `, [id]);

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Report not found',
      code: 'NOT_FOUND'
    });
  }

  const report = result.rows[0];

  res.json({
    success: true,
    data: {
      id: report.id,
      type: report.report_type,
      description: report.description,
      location: {
        lat: parseFloat(report.latitude),
        lon: parseFloat(report.longitude)
      },
      wardId: report.ward_id,
      wardName: report.ward_name,
      severity: report.severity,
      status: report.status,
      submittedBy: report.submitted_by ? {
        id: report.submitted_by,
        name: `${report.first_name || ''} ${report.last_name || ''}`.trim() || 'Anonymous'
      } : null,
      locationDetails: report.location_details,
      images: report.images,
      isVerified: report.is_verified,
      verifiedBy: report.verified_by,
      createdAt: report.created_at,
      updatedAt: report.updated_at
    }
  });
}));

/**
 * @route   POST /api/v1/reports
 * @desc    Submit a new pollution report
 * @access  Public
 */
router.post('/', optionalAuth, validateCreateReport, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { 
    report_type, 
    description, 
    latitude, 
    longitude, 
    severity = 'medium',
    location_details,
    images 
  } = req.body;

  // Determine ward based on coordinates (simplified - would use PostGIS in production)
  let wardId = null;
  const wardResult = await pool.query(`
    SELECT ward_id 
    FROM wards 
    WHERE is_active = true
    AND center_lat BETWEEN $1 - 0.1 AND $1 + 0.1
    AND center_lon BETWEEN $2 - 0.1 AND $2 + 0.1
    LIMIT 1
  `, [latitude, longitude]);

  if (wardResult.rows.length > 0) {
    wardId = wardResult.rows[0].ward_id;
  }

  const result = await pool.query(`
    INSERT INTO reports 
    (report_type, description, latitude, longitude, ward_id, severity, location_details, images, submitted_by)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
  `, [
    report_type,
    description,
    latitude,
    longitude,
    wardId,
    severity,
    location_details,
    images ? JSON.stringify(images) : null,
    req.user?.id || null
  ]);

  const report = result.rows[0];

  logger.info(`New pollution report submitted: ${report_type} at [${latitude}, ${longitude}]`);

  res.status(201).json({
    success: true,
    message: 'Report submitted successfully',
    data: {
      id: report.id,
      type: report.report_type,
      status: report.status,
      createdAt: report.created_at
    }
  });
}));

/**
 * @route   PUT /api/v1/reports/:id
 * @desc    Update report status
 * @access  Private (Admin/Editor)
 */
router.put('/:id', authenticate, authorize(ROLES.ADMIN, ROLES.EDITOR), validateReportId, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { id } = req.params;
  const { status, severity, description } = req.body;

  const result = await pool.query(`
    UPDATE reports
    SET status = COALESCE($1, status),
        severity = COALESCE($2, severity),
        description = COALESCE($3, description),
        updated_at = NOW()
    WHERE id = $4
    RETURNING *
  `, [status, severity, description, id]);

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Report not found',
      code: 'NOT_FOUND'
    });
  }

  const report = result.rows[0];

  logger.info(`Report ${id} updated to status: ${status} by ${req.user.email}`);

  res.json({
    success: true,
    message: 'Report updated successfully',
    data: {
      id: report.id,
      status: report.status,
      severity: report.severity,
      updatedAt: report.updated_at
    }
  });
}));

/**
 * @route   PUT /api/v1/reports/:id/verify
 * @desc    Verify a report
 * @access  Private (Admin/Editor)
 */
router.put('/:id/verify', authenticate, authorize(ROLES.ADMIN, ROLES.EDITOR), validateReportId, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { id } = req.params;

  const result = await pool.query(`
    UPDATE reports
    SET is_verified = true,
        verified_by = $1,
        updated_at = NOW()
    WHERE id = $2
    RETURNING *
  `, [req.user.id, id]);

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Report not found',
      code: 'NOT_FOUND'
    });
  }

  logger.info(`Report ${id} verified by ${req.user.email}`);

  res.json({
    success: true,
    message: 'Report verified successfully',
    data: {
      id: result.rows[0].id,
      isVerified: true,
      verifiedBy: req.user.id
    }
  });
}));

/**
 * @route   DELETE /api/v1/reports/:id
 * @desc    Delete a report
 * @access  Private (Admin only)
 */
router.delete('/:id', authenticate, authorize(ROLES.ADMIN), validateReportId, asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;
  const { id } = req.params;

  const result = await pool.query('DELETE FROM reports WHERE id = $1 RETURNING id', [id]);

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Report not found',
      code: 'NOT_FOUND'
    });
  }

  logger.info(`Report ${id} deleted by ${req.user.email}`);

  res.json({
    success: true,
    message: 'Report deleted successfully'
  });
}));

/**
 * @route   GET /api/v1/reports/statistics
 * @desc    Get report statistics
 * @access  Public
 */
router.get('/statistics/summary', asyncHandler(async (req, res) => {
  const pool = req.app.locals.pool;

  // Get counts by status
  const statusResult = await pool.query(`
    SELECT status, COUNT(*) as count
    FROM reports
    GROUP BY status
  `);

  // Get counts by type
  const typeResult = await pool.query(`
    SELECT report_type, COUNT(*) as count
    FROM reports
    GROUP BY report_type
  `);

  // Get counts by severity
  const severityResult = await pool.query(`
    SELECT severity, COUNT(*) as count
    FROM reports
    GROUP BY severity
  `);

  // Get reports in last 24h
  const recentResult = await pool.query(`
    SELECT COUNT(*) as count
    FROM reports
    WHERE created_at >= NOW() - INTERVAL '24 hours'
  `);

  const statusCounts = {};
  statusResult.rows.forEach(row => {
    statusCounts[row.status] = parseInt(row.count);
  });

  const typeCounts = {};
  typeResult.rows.forEach(row => {
    typeCounts[row.report_type] = parseInt(row.count);
  });

  const severityCounts = {};
  severityResult.rows.forEach(row => {
    severityCounts[row.severity] = parseInt(row.count);
  });

  res.json({
    success: true,
    data: {
      total: Object.values(statusCounts).reduce((sum, c) => sum + c, 0),
      last24Hours: parseInt(recentResult.rows[0].count),
      byStatus: statusCounts,
      byType: typeCounts,
      bySeverity: severityCounts
    }
  });
}));

module.exports = router;

