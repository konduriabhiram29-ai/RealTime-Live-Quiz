// backend/services/logstashService.js
/**
 * Logstash Service - Forward logs to Logstash via HTTP
 * Uses HTTP input on port 8080 as configured in livequiz.conf
 */

const axios = require('axios');

// Logstash HTTP input URL
const LOGSTASH_URL = process.env.LOGSTASH_URL || 'http://localhost:8080';
const LOGSTASH_ENABLED = process.env.LOGSTASH_ENABLED !== 'false';

/**
 * Send a log entry to Logstash via HTTP
 * @param {Object} logData - Log entry data
 * @param {string} logData.level - Log level (INFO, WARN, ERROR, DEBUG)
 * @param {string} logData.service - Service name
 * @param {string} logData.message - Log message
 * @param {Object} [logData.metadata] - Additional metadata
 * @returns {Promise<boolean>} - Success status
 */
async function sendToLogstash(logData) {
    if (!LOGSTASH_ENABLED) {
        console.log('[LogstashService] Logstash forwarding disabled');
        return false;
    }

    try {
        const payload = {
            '@timestamp': new Date().toISOString(),
            level: (logData.level || 'INFO').toUpperCase(),
            service: logData.service || 'LiveQuiz',
            message: logData.message,
            metadata: logData.metadata || {},
            application: 'livequiz',
            environment: process.env.NODE_ENV || 'development'
        };

        await axios.post(LOGSTASH_URL, payload, {
            headers: { 'Content-Type': 'application/json' },
            timeout: 3000
        });

        console.log(`[LogstashService] Log forwarded: ${logData.level} - ${logData.service}`);
        return true;
    } catch (error) {
        // Don't fail the main log operation if Logstash is unavailable
        console.warn(`[LogstashService] Failed to forward log to Logstash: ${error.message}`);
        return false;
    }
}

/**
 * Send multiple logs in batch to Logstash
 * @param {Array} logs - Array of log entries
 * @returns {Promise<number>} - Number of successfully sent logs
 */
async function sendBatchToLogstash(logs) {
    if (!LOGSTASH_ENABLED || !Array.isArray(logs) || logs.length === 0) {
        return 0;
    }

    let successCount = 0;
    for (const log of logs) {
        const success = await sendToLogstash(log);
        if (success) successCount++;
    }
    return successCount;
}

/**
 * Check if Logstash is available
 * @returns {Promise<boolean>}
 */
async function checkLogstashHealth() {
    if (!LOGSTASH_ENABLED) {
        return false;
    }

    try {
        // Send a health check ping
        await axios.post(LOGSTASH_URL, {
            '@timestamp': new Date().toISOString(),
            level: 'DEBUG',
            service: 'HealthCheck',
            message: 'Logstash health check',
            application: 'livequiz'
        }, {
            timeout: 2000
        });
        return true;
    } catch (error) {
        return false;
    }
}

module.exports = {
    sendToLogstash,
    sendBatchToLogstash,
    checkLogstashHealth,
    LOGSTASH_URL,
    LOGSTASH_ENABLED
};
