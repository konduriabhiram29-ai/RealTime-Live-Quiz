// backend/utils/metrics.js

const promClient = require('prom-client');


const register = new promClient.Registry();

// Add default Node.js metrics
promClient.collectDefaultMetrics({ register });

// ========== Custom Metrics ==========

// HTTP Request Duration Histogram
const httpRequestDuration = new promClient.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 5]
});
register.registerMetric(httpRequestDuration);

// HTTP Request Counter
const httpRequestsTotal = new promClient.Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status']
});
register.registerMetric(httpRequestsTotal);

// Active Users Gauge
const activeUsersGauge = new promClient.Gauge({
    name: 'livequiz_active_users_count',
    help: 'Number of currently active user sessions'
});
register.registerMetric(activeUsersGauge);

// WebSocket Connections Gauge
const wsConnectionsGauge = new promClient.Gauge({
    name: 'livequiz_websocket_connections_total',
    help: 'Number of active WebSocket connections'
});
register.registerMetric(wsConnectionsGauge);

// Active Quizzes Gauge
const activeQuizzesGauge = new promClient.Gauge({
    name: 'livequiz_active_quizzes_count',
    help: 'Number of currently live quizzes'
});
register.registerMetric(activeQuizzesGauge);

// Quiz Submissions Counter
const quizSubmissionsTotal = new promClient.Counter({
    name: 'livequiz_quiz_submissions_total',
    help: 'Total number of quiz answer submissions'
});
register.registerMetric(quizSubmissionsTotal);

// Error Counter
const errorsTotal = new promClient.Counter({
    name: 'livequiz_errors_total',
    help: 'Total number of errors',
    labelNames: ['type', 'service']
});
register.registerMetric(errorsTotal);

// ========== Application Log Metrics ==========

// Log Counter by level and service
const logsTotal = new promClient.Counter({
    name: 'livequiz_logs_total',
    help: 'Total number of log entries',
    labelNames: ['level', 'service']
});
register.registerMetric(logsTotal);

// Last log timestamp
const lastLogTimestamp = new promClient.Gauge({
    name: 'livequiz_last_log_timestamp',
    help: 'Timestamp of the last log entry (Unix ms)'
});
register.registerMetric(lastLogTimestamp);

// ========== Middleware ==========

/**
 * Express middleware to track HTTP request metrics
 */
function httpMetricsMiddleware(req, res, next) {
    const start = Date.now();

    res.on('finish', () => {
        const duration = (Date.now() - start) / 1000;
        const route = req.route?.path || req.path || 'unknown';
        const labels = {
            method: req.method,
            route: route,
            status: res.statusCode
        };

        httpRequestDuration.observe(labels, duration);
        httpRequestsTotal.inc(labels);
    });

    next();
}

/**
 * Update WebSocket connection count
 */
function updateWsConnections(count) {
    wsConnectionsGauge.set(count);
}

/**
 * Update active users count
 */
function updateActiveUsers(count) {
    activeUsersGauge.set(count);
}

/**
 * Update active quizzes count
 */
function updateActiveQuizzes(count) {
    activeQuizzesGauge.set(count);
}

/**
 * Increment quiz submissions
 */
function incQuizSubmissions() {
    quizSubmissionsTotal.inc();
}

/**
 * Increment error counter
 */
function incErrors(type = 'unknown', service = 'api') {
    errorsTotal.inc({ type, service });
}

/**
 * Increment log counter
 */
function incLogs(level = 'INFO', service = 'unknown') {
    logsTotal.inc({ level: level.toUpperCase(), service });
}

/**
 * Update last log timestamp
 */
function updateLastLogTimestamp(timestamp = Date.now()) {
    lastLogTimestamp.set(timestamp);
}

/**
 * Get metrics endpoint handler
 */
async function metricsHandler(req, res) {
    try {
        res.set('Content-Type', register.contentType);
        res.end(await register.metrics());
    } catch (err) {
        res.status(500).end(err);
    }
}

module.exports = {
    register,
    httpMetricsMiddleware,
    metricsHandler,
    updateWsConnections,
    updateActiveUsers,
    updateActiveQuizzes,
    incQuizSubmissions,
    incErrors,
    incLogs,
    updateLastLogTimestamp,
    // Export individual metrics for direct access
    metrics: {
        httpRequestDuration,
        httpRequestsTotal,
        activeUsersGauge,
        wsConnectionsGauge,
        activeQuizzesGauge,
        quizSubmissionsTotal,
        errorsTotal,
        logsTotal,
        lastLogTimestamp
    }
};
