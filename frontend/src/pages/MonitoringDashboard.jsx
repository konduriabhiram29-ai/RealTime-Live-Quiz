// frontend/src/pages/MonitoringDashboard.jsx
import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./MonitoringDashboard.css";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

/**
 * MonitoringDashboard - System Monitoring & Logs
 * Forest Green Theme with auto-refresh
 */
export default function MonitoringDashboard() {
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [autoRefresh, setAutoRefresh] = useState(true);

    const fetchDashboardData = useCallback(async () => {
        try {
            const response = await fetch(`${API_URL}/api/dashboard/status`);
            if (!response.ok) throw new Error("Failed to fetch dashboard data");
            const result = await response.json();
            setData(result);
            setLastUpdated(new Date());
            setError(null);
        } catch (err) {
            console.error("Dashboard fetch error:", err);
            setError(err.message);
            // Try to fetch mock data on error
            try {
                const mockResponse = await fetch(`${API_URL}/api/dashboard/status?mock=true`);
                if (mockResponse.ok) {
                    const mockResult = await mockResponse.json();
                    setData(mockResult);
                    setLastUpdated(new Date());
                }
            } catch (mockErr) {
                console.error("Mock data fetch also failed:", mockErr);
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();

        // Auto-refresh every 5 seconds for real-time updates
        let interval;
        if (autoRefresh) {
            interval = setInterval(fetchDashboardData, 5000);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [fetchDashboardData, autoRefresh]);

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case "online":
            case "healthy":
                return "status-green";
            case "degraded":
            case "partial":
            case "idle":
                return "status-yellow";
            case "down":
            case "error":
                return "status-red";
            default:
                return "status-gray";
        }
    };

    const getStatusIcon = (status) => {
        switch (status?.toLowerCase()) {
            case "online":
            case "healthy":
                return "✓";
            case "degraded":
            case "partial":
                return "●";
            case "idle":
                return "○";
            case "down":
            case "error":
                return "✕";
            default:
                return "?";
        }
    };



    const handleLogout = () => {
        sessionStorage.clear();
        navigate("/login");
    };

    if (loading && !data) {
        return (
            <div className="mon-dashboard">
                <div className="mon-loading">
                    <div className="mon-spinner"></div>
                    <p>Loading monitoring data...</p>
                </div>
            </div>
        );
    }

    const { metrics, services, events } = data || {};

    return (
        <div className="mon-dashboard">
            {/* Header */}
            <header className="mon-header">
                <div className="mon-brand">
                    <div className="mon-logo">📊</div>
                    <h1 className="mon-title">System Monitoring & Logs</h1>
                </div>
                <div className="mon-header-actions">
                    <button
                        className="mon-back-btn"
                        onClick={() => navigate("/teacher")}
                    >
                        ← Back
                    </button>
                    <button
                        className={`mon-refresh-btn ${autoRefresh ? "active" : ""}`}
                        onClick={() => setAutoRefresh(!autoRefresh)}
                    >
                        {autoRefresh ? "⟳ Auto" : "⟳ Manual"}
                    </button>
                    <button className="mon-refresh-btn" onClick={fetchDashboardData}>
                        Refresh Now
                    </button>
                    <button className="mon-logout-btn" onClick={handleLogout}>
                        Logout
                    </button>
                </div>
            </header>

            {/* Error Banner */}
            {error && (
                <div className="mon-error-banner">
                    ⚠️ {error} - Showing cached/mock data
                </div>
            )}

            {/* Top Metric Cards */}
            <div className="mon-metrics-grid">
                {/* Server Status */}
                <div className="mon-metric-card">
                    <div className={`mon-metric-icon ${getStatusColor(metrics?.serverStatus)}`}>
                        {getStatusIcon(metrics?.serverStatus)}
                    </div>
                    <div className="mon-metric-content">
                        <div className="mon-metric-label">Server Status</div>
                        <div className="mon-metric-value">{metrics?.serverStatus || "Unknown"}</div>
                        <div className="mon-metric-sub">Uptime: {metrics?.uptime || "N/A"}</div>
                    </div>
                </div>

                {/* Average Latency */}
                <div className="mon-metric-card">
                    <div className="mon-metric-icon status-blue">⏱</div>
                    <div className="mon-metric-content">
                        <div className="mon-metric-label">Average Latency</div>
                        <div className="mon-metric-value">{metrics?.latency ?? "N/A"} ms</div>
                        <div className="mon-metric-sub">Last 5 minutes</div>
                    </div>
                </div>

                {/* Error Rate */}
                <div className="mon-metric-card">
                    <div className={`mon-metric-icon ${(metrics?.errorRate || 0) > 0 ? "status-yellow" : "status-green"}`}>
                        ⚠
                    </div>
                    <div className="mon-metric-content">
                        <div className="mon-metric-label">Error Rate</div>
                        <div className="mon-metric-value">Errors: {metrics?.errorRate ?? 0}</div>
                        <div className="mon-metric-sub">Last 5 minutes</div>
                    </div>
                </div>

                {/* Active Users */}
                <div className="mon-metric-card">
                    <div className="mon-metric-icon status-blue">👤</div>
                    <div className="mon-metric-content">
                        <div className="mon-metric-label">Active Users</div>
                        <div className="mon-metric-value">Active: {metrics?.activeUsers ?? "N/A"}</div>
                        <div className="mon-metric-sub">Live Connections: {metrics?.liveConnections ?? "N/A"}</div>
                    </div>
                </div>
            </div>

            {/* Middle Section - Service Health & Events */}
            <div className="mon-middle-grid">
                {/* Service Health */}
                <div className="mon-card">
                    <h2 className="mon-card-title">Service Health</h2>
                    <div className="mon-services-list">
                        {services?.map((service, idx) => (
                            <div key={idx} className="mon-service-item">
                                <div className={`mon-service-status ${getStatusColor(service.status)}`}>
                                    {getStatusIcon(service.status)}
                                </div>
                                <span className="mon-service-name">{service.name}</span>
                                <span className={`mon-service-badge ${getStatusColor(service.status)}`}>
                                    {service.status}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Recent Events */}
                <div className="mon-card">
                    <h2 className="mon-card-title">Recent System Events</h2>
                    <div className="mon-events-list">
                        {events?.length > 0 ? (
                            events.map((event, idx) => (
                                <div key={idx} className="mon-event-item">
                                    <span className="mon-event-time">{event.time}</span>
                                    <span className="mon-event-sep">–</span>
                                    <span className="mon-event-message">{event.message}</span>
                                </div>
                            ))
                        ) : (
                            <div className="mon-empty">No recent events</div>
                        )}
                    </div>
                </div>
            </div>

            {/* Application Logs */}
            <div className="mon-logs-section">
                <div className="mon-card mon-logs-card">
                    <h2 className="mon-card-title">Application Logs</h2>
                    <div className="mon-logs-container">
                        <table className="mon-logs-table">
                            <thead>
                                <tr>
                                    <th>Time</th>
                                    <th>Level</th>
                                    <th>Service</th>
                                    <th>Message</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data?.logs?.length > 0 ? (
                                    data.logs.map((log, idx) => (
                                        <tr key={log.id || idx} className={`log-${log.level?.toLowerCase()}`}>
                                            <td className="mon-log-time">{log.time}</td>
                                            <td className="mon-log-level">{log.level}</td>
                                            <td className="mon-log-service">{log.service}</td>
                                            <td className="mon-log-message">{log.message}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="4" className="mon-empty">No logs available</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <footer className="mon-footer">
                <span>
                    Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : "Never"}
                    {autoRefresh && " - Auto-refreshing (5s)"}
                </span>
                {data?.isMockData && <span className="mon-mock-badge">Mock Data</span>}
            </footer>
        </div>
    );
}
