# Monitoring Stack Setup

This directory contains configuration for the LiveQuiz monitoring stack using Docker.

## Services

| Service | Port | Description |
|---------|------|-------------|
| Prometheus | 9090 | Metrics collection & storage |
| Elasticsearch | 9200 | Log storage & search |
| Logstash | 5044 | Log processing pipeline |
| Kibana | 5601 | Log visualization (optional) |
| Redis | 6379 | Cache & session storage |

## Quick Start

### 1. Start the Monitoring Stack

```bash
# From project root
docker-compose up -d
```

### 2. Verify Services

```bash
# Check all containers are running
docker-compose ps

# Check Prometheus
curl http://localhost:9090/-/healthy

# Check Elasticsearch
curl http://localhost:9200/_cluster/health

# Check Logstash
curl http://localhost:9600
```

### 3. Start Backend (with metrics)

```bash
cd backend
npm install  # Ensure prom-client is installed
node server.js
```

### 4. Access Dashboards

- **Prometheus**: http://localhost:9090
- **Kibana**: http://localhost:5601
- **LiveQuiz Monitoring**: http://localhost:3000/monitoring
- **Metrics Endpoint**: http://localhost:5000/metrics

## Configuration Files

```
monitoring/
├── prometheus.yml              # Prometheus scrape config
└── logstash/
    ├── config/
    │   └── logstash.yml        # Logstash main config
    └── pipeline/
        └── livequiz.conf       # Log processing pipeline
```

## Environment Variables

Add to `.env`:

```env
PROMETHEUS_URL=http://localhost:9090
ELASTICSEARCH_URL=http://localhost:9200
ELASTICSEARCH_LOG_INDEX=livequiz-logs-*
```

## Stop Services

```bash
docker-compose down

# Remove volumes too
docker-compose down -v
```

## Troubleshooting

### Prometheus can't reach backend
- Ensure `host.docker.internal` resolves (Windows/Mac)
- On Linux, use `--add-host=host.docker.internal:host-gateway`

### Elasticsearch out of memory
- Reduce heap size in docker-compose.yml: `ES_JAVA_OPTS=-Xms256m -Xmx256m`

### Logstash not receiving logs
- Check port 5044 is accessible
- Verify pipeline config syntax
