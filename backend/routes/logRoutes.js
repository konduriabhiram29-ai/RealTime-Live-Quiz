// backend/routes/logRoutes.js
/**
 * Log Routes - Application Logs API
 * Provides endpoints for creating and retrieving logs
 */

const express = require('express');
const router = express.Router();
const Log = require('../models/Log');
const { sendToLogstash } = require('../services/logstashService');
const { getIo } = require('../sockets');

// Import Prometheus metrics (optional - graceful fallback)
let incLogs, updateLastLogTimestamp;
try {
    const metrics = require('../utils/metrics');
    incLogs = metrics.incLogs;
    updateLastLogTimestamp = metrics.updateLastLogTimestamp;
} catch (err) {
    // Metrics not available
    incLogs = () => { };
    updateLastLogTimestamp = () => { };
}

/**
 * Validation middleware for log creation
 */
function validateLogInput(req, res, next) {
    const { service, message, level } = req.body;

    if (!service || typeof service !== 'string' || service.trim().length === 0) {
        return res.status(400).json({
            ok: false,
            error: 'Validation error',
            message: 'Service name is required'
        });
    }

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
        return res.status(400).json({
            ok: false,
            error: 'Validation error',
            message: 'Log message is required'
        });
    }

    if (level && !['INFO', 'WARN', 'ERROR', 'DEBUG'].includes(level.toUpperCase())) {
        return res.status(400).json({
            ok: false,
            error: 'Validation error',
            message: 'Level must be one of: INFO, WARN, ERROR, DEBUG'
        });
    }

    next();
}

/**
 * POST /api/logs
 * Create a new log entry
 * Body: { level, service, message, metadata }
 */
router.post('/', validateLogInput, async (req, res) => {
    try {
        const { level = 'INFO', service, message, metadata = {} } = req.body;
        const timestamp = new Date();

        // Create log in MongoDB
        const log = await Log.create({
            timestamp,
            level: level.toUpperCase(),
            service: service.trim(),
            message: message.trim(),
            metadata
        });

        // Format for response and broadcast
        const formattedLog = {
            id: log._id,
            time: timestamp.toLocaleTimeString('en-US', {
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            }),
            timestamp: log.timestamp,
            level: log.level,
            service: log.service,
            message: log.message,
            metadata: log.metadata
        };

        // Increment Prometheus metric
        incLogs(log.level, log.service);
        updateLastLogTimestamp(timestamp.getTime());

        // Forward to Logstash (async, don't wait)
        sendToLogstash({
            level: log.level,
            service: log.service,
            message: log.message,
            metadata: log.metadata
        }).catch(err => console.warn('Logstash forward failed:', err.message));

        // Broadcast via WebSocket
        try {
            const io = getIo();
            if (io) {
                io.emit('log:new', formattedLog);
            }
        } catch (err) {
            console.warn('WebSocket broadcast failed:', err.message);
        }

        res.status(201).json({
            ok: true,
            data: formattedLog,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Create log error:', error);
        res.status(500).json({
            ok: false,
            error: 'Failed to create log',
            message: error.message
        });
    }
});

/**
 * GET /api/logs
 * Retrieve logs with optional filters
 * Query params:
 *   - level: Filter by level (can be comma-separated for multiple)
 *   - service: Filter by service (partial match)
 *   - limit: Number of logs to return (default: 20, max: 100)
 *   - offset: Pagination offset (default: 0)
 */
router.get('/', async (req, res) => {
    try {
        let { level, service, limit = 20, offset = 0 } = req.query;

        // Parse and validate pagination
        limit = Math.min(Math.max(parseInt(limit) || 20, 1), 100);
        offset = Math.max(parseInt(offset) || 0, 0);

        // Parse level filter (supports comma-separated values)
        let levelFilter = null;
        if (level) {
            levelFilter = level.split(',').map(l => l.trim().toUpperCase()).filter(Boolean);
            if (levelFilter.length === 1) levelFilter = levelFilter[0];
        }

        // Get logs with filters
        const logs = await Log.getFormattedLogs({
            level: levelFilter,
            service,
            limit,
            offset
        });

        // Get total count for pagination
        const total = await Log.getCount({
            level: levelFilter,
            service
        });

        res.json({
            ok: true,
            data: logs,
            pagination: {
                limit,
                offset,
                total,
                hasMore: offset + logs.length < total
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Get logs error:', error);
        res.status(500).json({
            ok: false,
            error: 'Failed to retrieve logs',
            message: error.message
        });
    }
});

/**
 * GET /api/logs/stats
 * Get log statistics
 */
router.get('/stats', async (req, res) => {
    try {
        const stats = await Log.aggregate([
            {
                $group: {
                    _id: '$level',
                    count: { $sum: 1 }
                }
            }
        ]);

        const totalCount = await Log.countDocuments();
        const last24h = await Log.countDocuments({
            timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
        });

        res.json({
            ok: true,
            data: {
                total: totalCount,
                last24h,
                byLevel: stats.reduce((acc, s) => {
                    acc[s._id] = s.count;
                    return acc;
                }, {})
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Get log stats error:', error);
        res.status(500).json({
            ok: false,
            error: 'Failed to retrieve log stats',
            message: error.message
        });
    }
});

/**
 * DELETE /api/logs
 * Delete old logs (admin only, for cleanup)
 * Query params:
 *   - olderThan: Delete logs older than this many days (default: 30)
 */
router.delete('/', async (req, res) => {
    try {
        const days = parseInt(req.query.olderThan) || 30;
        const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

        const result = await Log.deleteMany({
            timestamp: { $lt: cutoffDate }
        });

        res.json({
            ok: true,
            data: {
                deletedCount: result.deletedCount,
                olderThan: `${days} days`,
                cutoffDate: cutoffDate.toISOString()
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Delete logs error:', error);
        res.status(500).json({
            ok: false,
            error: 'Failed to delete logs',
            message: error.message
        });
    }
});

module.exports = router;
