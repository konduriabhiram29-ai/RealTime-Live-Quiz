// backend/models/Log.js
/**
 * Log Model - Application Logs Schema
 * Stores system logs for monitoring dashboard
 */

const mongoose = require('mongoose');

const LogSchema = new mongoose.Schema({
    timestamp: {
        type: Date,
        default: Date.now,
        index: true
    },
    level: {
        type: String,
        enum: ['INFO', 'WARN', 'ERROR', 'DEBUG'],
        default: 'INFO',
        uppercase: true,
        index: true
    },
    service: {
        type: String,
        required: [true, 'Service name is required'],
        trim: true,
        index: true
    },
    message: {
        type: String,
        required: [true, 'Log message is required'],
        trim: true
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true, // Adds createdAt and updatedAt
    collection: 'logs'
});

// Index for efficient querying by timestamp (descending for latest first)
LogSchema.index({ timestamp: -1 });
LogSchema.index({ level: 1, timestamp: -1 });
LogSchema.index({ service: 1, timestamp: -1 });

// Static method to get formatted logs for dashboard
LogSchema.statics.getFormattedLogs = async function (options = {}) {
    const {
        level,
        service,
        limit = 20,
        offset = 0
    } = options;

    const query = {};

    if (level) {
        if (Array.isArray(level)) {
            query.level = { $in: level.map(l => l.toUpperCase()) };
        } else {
            query.level = level.toUpperCase();
        }
    }

    if (service) {
        query.service = { $regex: service, $options: 'i' };
    }

    const logs = await this.find(query)
        .sort({ timestamp: -1 })
        .skip(offset)
        .limit(limit)
        .lean();

    return logs.map(log => ({
        id: log._id,
        time: new Date(log.timestamp).toLocaleTimeString('en-US', {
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
    }));
};

// Static method to get total count for pagination
LogSchema.statics.getCount = async function (options = {}) {
    const { level, service } = options;
    const query = {};

    if (level) {
        if (Array.isArray(level)) {
            query.level = { $in: level.map(l => l.toUpperCase()) };
        } else {
            query.level = level.toUpperCase();
        }
    }

    if (service) {
        query.service = { $regex: service, $options: 'i' };
    }

    return this.countDocuments(query);
};

module.exports = mongoose.model('Log', LogSchema);
