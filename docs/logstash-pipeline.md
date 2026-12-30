# Logstash Pipeline for LiveQuiz

This document describes how to configure Logstash to collect and process LiveQuiz application logs.

## Elasticsearch Index Pattern

The monitoring dashboard queries: `livequiz-logs-*`

## Expected Log Fields

| Field | Type | Description |
|-------|------|-------------|
| `@timestamp` | date | Log timestamp (ISO 8601) |
| `level` | string | Log level: ERROR, WARN, INFO, DEBUG |
| `service` | string | Service name: API, WebSocket, Database |
| `message` | string | Log message content |

## Sample Logstash Pipeline

### `logstash.conf`

```conf
input {
  # Read from application log files
  file {
    path => "/var/log/livequiz/*.log"
    start_position => "beginning"
    sincedb_path => "/dev/null"
    codec => json
  }
  
  # OR receive logs via TCP
  tcp {
    port => 5044
    codec => json
  }
}

filter {
  # Parse JSON logs
  if [message] =~ /^\{/ {
    json {
      source => "message"
      target => "parsed"
    }
    
    mutate {
      add_field => {
        "level" => "%{[parsed][level]}"
        "service" => "%{[parsed][service]}"
      }
      replace => { "message" => "%{[parsed][message]}" }
    }
  }
  
  # Set service from path if not present
  if ![service] {
    if [path] =~ /api/ {
      mutate { add_field => { "service" => "API" } }
    } else if [path] =~ /socket/ {
      mutate { add_field => { "service" => "WebSocket" } }
    } else {
      mutate { add_field => { "service" => "System" } }
    }
  }
  
  # Default level to INFO
  if ![level] {
    mutate { add_field => { "level" => "INFO" } }
  }
}

output {
  elasticsearch {
    hosts => ["localhost:9200"]
    index => "livequiz-logs-%{+YYYY.MM.dd}"
  }
  
  # Debug output
  stdout { codec => rubydebug }
}
```

## Winston Logger Configuration

In your Node.js backend, configure Winston to send logs to Logstash:

```bash
npm install winston winston-elasticsearch
```

```javascript
// backend/utils/logger.js
const winston = require('winston');
const { ElasticsearchTransport } = require('winston-elasticsearch');

const esTransport = new ElasticsearchTransport({
  level: 'info',
  clientOpts: { node: 'http://localhost:9200' },
  indexPrefix: 'livequiz-logs'
});

const logger = winston.createLogger({
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    esTransport
  ]
});

module.exports = logger;
```

## Environment Variables

Set these in `.env`:

```
ELASTICSEARCH_URL=http://localhost:9200
ELASTICSEARCH_LOG_INDEX=livequiz-logs-*
```
