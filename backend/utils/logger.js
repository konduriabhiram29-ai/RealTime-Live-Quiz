// backend/utils/logger.js
/**
 * Application Logger Utility
 * Logs events to MongoDB and broadcasts via WebSocket
 */

const Log = require('../models/Log');
const { getIo } = require('../sockets');

// Import Prometheus metrics (optional)
let incLogs, updateLastLogTimestamp;
try {
    const metrics = require('./metrics');
    incLogs = metrics.incLogs;
    updateLastLogTimestamp = metrics.updateLastLogTimestamp;
} catch (err) {
    incLogs = () => { };
    updateLastLogTimestamp = () => { };
}

// Import Logstash service (optional)
let sendToLogstash;
try {
    const logstashService = require('../services/logstashService');
    sendToLogstash = logstashService.sendToLogstash;
} catch (err) {
    sendToLogstash = () => Promise.resolve(false);
}

/**
 * Log an event to MongoDB, Prometheus, Logstash, and broadcast via WebSocket
 * @param {string} level - Log level: INFO, WARN, ERROR, DEBUG
 * @param {string} service - Service name: Auth, WebSocket, Quiz, Database, API, System
 * @param {string} message - Log message
 * @param {Object} metadata - Optional additional data
 */
async function log(level, service, message, metadata = {}) {
    const timestamp = new Date();
    const normalizedLevel = (level || 'INFO').toUpperCase();

    try {
        // Save to MongoDB
        const logEntry = await Log.create({
            timestamp,
            level: normalizedLevel,
            service,
            message,
            metadata
        });

        // Format for broadcast
        const formattedLog = {
            id: logEntry._id,
            time: timestamp.toLocaleTimeString('en-US', {
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            }),
            timestamp: logEntry.timestamp,
            level: normalizedLevel,
            service,
            message,
            metadata
        };

        // Update Prometheus metrics
        incLogs(normalizedLevel, service);
        updateLastLogTimestamp(timestamp.getTime());

        // Broadcast via WebSocket
        try {
            const io = getIo();
            if (io) {
                io.emit('log:new', formattedLog);
            }
        } catch (err) {
            // Socket not ready
        }

        // Forward to Logstash (async, don't wait)
        sendToLogstash({ level: normalizedLevel, service, message, metadata })
            .catch(() => { });

        return formattedLog;
    } catch (err) {
        console.error('[Logger] Failed to save log:', err.message);
        return null;
    }
}

// Convenience methods
const logger = {
    info: (service, message, metadata) => log('INFO', service, message, metadata),
    warn: (service, message, metadata) => log('WARN', service, message, metadata),
    error: (service, message, metadata) => log('ERROR', service, message, metadata),
    debug: (service, message, metadata) => log('DEBUG', service, message, metadata),
    log
};

module.exports = logger;
