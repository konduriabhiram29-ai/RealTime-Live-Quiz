# Prometheus Configuration for LiveQuiz

This document describes how to configure Prometheus to collect metrics from LiveQuiz.

## Prometheus Metric Names

The monitoring dashboard expects the following metrics:

| Metric Name | Type | Description |
|-------------|------|-------------|
| `process_uptime_seconds` | Gauge | Server uptime in seconds |
| `http_request_duration_seconds_bucket` | Histogram | HTTP request latency distribution |
| `http_requests_total{status}` | Counter | Total HTTP requests by status code |
| `livequiz_active_users_count` | Gauge | Currently active user sessions |
| `livequiz_websocket_connections_total` | Gauge | Active WebSocket connections |

## Sample prometheus.yml

```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: 'livequiz-backend'
    static_configs:
      - targets: ['localhost:5000']
    metrics_path: '/metrics'
    scheme: http

  - job_name: 'node-exporter'
    static_configs:
      - targets: ['localhost:9100']
```

## Adding Prometheus Metrics to Express

Install `prom-client`:

```bash
cd backend
npm install prom-client
```

Add metrics endpoint in `server.js`:

```javascript
const promClient = require('prom-client');

// Create default metrics
promClient.collectDefaultMetrics();

// Custom metrics
const activeUsers = new promClient.Gauge({
  name: 'livequiz_active_users_count',
  help: 'Number of active user sessions'
});

const wsConnections = new promClient.Gauge({
  name: 'livequiz_websocket_connections_total',
  help: 'Number of active WebSocket connections'
});

// Metrics endpoint
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', promClient.register.contentType);
  res.end(await promClient.register.metrics());
});
```

## Environment Variables

Set these in `.env`:

```
PROMETHEUS_URL=http://localhost:9090
```
