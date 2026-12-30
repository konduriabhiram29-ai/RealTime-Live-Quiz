// backend/routes/dashboardRoutes.js
/**
 * Dashboard Routes - System Monitoring & Logs API
 * Provides endpoints for the monitoring dashboard
 */

const express = require('express');
const router = express.Router();
const monitoringService = require('../services/monitoringService');

/**
 * GET /api/dashboard/metrics
 * Returns Prometheus metrics only
 */
router.get('/metrics', async (req, res) => {
    try {
        const metrics = await monitoringService.fetchPrometheusMetrics();
        res.json({
            ok: true,
            data: metrics,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Dashboard metrics error:', error);
        res.status(500).json({
            ok: false,
            error: 'Failed to fetch metrics',
            message: error.message
        });
    }
});

/**
 * GET /api/dashboard/logs
 * Returns Elasticsearch logs only
 * Query params:
 *   - limit: number of logs to fetch (default: 10, max: 50)
 */
router.get('/logs', async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 10, 50);
        const logs = await monitoringService.fetchElasticsearchLogs(limit);

        res.json({
            ok: true,
            data: logs || [],
            available: logs !== null,
            count: logs ? logs.length : 0,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Dashboard logs error:', error);
        res.status(500).json({
            ok: false,
            error: 'Failed to fetch logs',
            message: error.message
        });
    }
});

/**
 * GET /api/dashboard/services
 * Returns service health status
 */
router.get('/services', async (req, res) => {
    try {
        const services = await monitoringService.checkAllServices();
        res.json({
            ok: true,
            data: services,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Dashboard services error:', error);
        res.status(500).json({
            ok: false,
            error: 'Failed to check services',
            message: error.message
        });
    }
});

/**
 * GET /api/dashboard/events
 * Returns recent system events
 */
router.get('/events', async (req, res) => {
    try {
        const events = await monitoringService.getRecentEvents();
        res.json({
            ok: true,
            data: events,
            count: events.length,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Dashboard events error:', error);
        res.status(500).json({
            ok: false,
            error: 'Failed to fetch events',
            message: error.message
        });
    }
});

/**
 * GET /api/dashboard/status
 * Returns ALL dashboard data combined (metrics, services, events, logs)
 * This is the primary endpoint for the dashboard UI
 * Query params:
 *   - mock: if 'true', returns mock data for testing
 */
router.get('/status', async (req, res) => {
    try {
        const useMock = req.query.mock === 'true';

        const status = useMock
            ? monitoringService.getMockDashboardStatus()
            : await monitoringService.getDashboardStatus();

        res.json({
            ok: true,
            ...status
        });
    } catch (error) {
        console.error('Dashboard status error:', error);
        // Return mock data on error for graceful degradation
        const mockData = monitoringService.getMockDashboardStatus();
        res.json({
            ok: true,
            ...mockData,
            error: 'Partial data - some services unavailable'
        });
    }
});

/**
 * GET /api/dashboard/health
 * Simple health check endpoint
 */
router.get('/health', (req, res) => {
    res.json({
        ok: true,
        status: 'healthy',
        uptime: monitoringService.formatUptime(process.uptime() * 1000),
        timestamp: new Date().toISOString()
    });
});

module.exports = router;
