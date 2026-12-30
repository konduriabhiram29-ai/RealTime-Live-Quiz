<div align="center">

# ⚡ RealTime Live Quiz

**Full-Stack Real-Time Multiplayer Quiz Platform with Distributed Job Queues & Observability**  
*Built with React, Node.js, Express, Socket.IO, MongoDB, Redis, BullMQ, Prometheus & ELK Stack*

[![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-BullMQ-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![Prometheus](https://img.shields.io/badge/Prometheus-Monitoring-E6522C?style=for-the-badge&logo=prometheus&logoColor=white)](https://prometheus.io/)

</div>

---

## 📖 Table of Contents
1. [Overview](#-overview)
2. [Core Features](#-core-features)
3. [System Architecture](#-system-architecture)
4. [Project Structure](#-project-structure)
5. [Quick Start Guide](#-quick-start-guide)
6. [API & WebSocket Overview](#-api--websocket-overview)
7. [Team & Collaborators](#-team--collaborators)

---

## 🌟 Overview

**RealTime Live Quiz** is a scalable, real-time interactive quiz platform enabling teachers to host live timed quizzes via 6-character join codes while students compete simultaneously with instant answer feedback and live leaderboard synchronization.

To support concurrency and production-grade observability, quiz state and session tokens are backed by **Redis**, asynchronous scoring/timers/leaderboard broadcasts run through **BullMQ workers**, and runtime telemetry flows into **Prometheus** and an **Elasticsearch / Logstash / Kibana (ELK)** stack.

---

## 🚀 Core Features

- **Role-Based JWT Auth + Redis Sessions:** Teacher and student registration/login (`bcryptjs` + `jsonwebtoken`) with Redis-backed active session validation and logout revocation.
- **Live Quiz Rooms & Join Codes:** Teachers create timed quizzes with unique 6-character join codes (`GET /api/quiz/code/:code`) and control live session transitions (`quiz:statusUpdate`).
- **Low-Latency Socket.IO Sync:** Real-time room joining (`quiz:join`), server-timestamped countdown synchronization, live question broadcasts (`quiz:question`), and answer count updates (`quiz:answerUpdate`).
- **Distributed BullMQ Worker Queues:** Four dedicated Redis-backed queues (`questionTimer`, `scoreCalculation`, `leaderboard`, `cleanup`) with exponential/fixed retry policies.
- **Full Observability Stack:** Instrumented `/metrics` endpoint via `prom-client`, structured logging to Logstash/Elasticsearch, and a built-in `/monitoring` dashboard UI (`GET /api/dashboard/status`).

---

## 🏗️ System Architecture

```text
                [ React 19 + Tailwind CSS Frontend (:3000) ]
                     │                               ▲
             REST / JWT (HTTPS)              Socket.IO (WebSockets)
                     ▼                               │
        ┌──────────────────────────────────────────────────────────┐
        │          Express 5 + Socket.IO Backend (:5000)           │
        ├────────────────────────────┬─────────────────────────────┤
        │  REST Controllers & Auth   │   Real-Time Socket Handler  │
        │  (/api/auth, /api/quiz,    │   (quiz:join, timers,       │
        │   /api/dashboard, /metrics)│    live answers)            │
        └─────────────┬──────────────┴──────────────┬──────────────┘
                      │                             │
          ┌───────────▼───────────┐     ┌───────────▼───────────┐
          │   MongoDB (Mongoose)  │     │    Redis + BullMQ     │
          │  Users, Quizzes, Logs │     │ Sessions & 4 Workers  │
          └───────────────────────┘     └───────────────────────┘
                                                    │
        ┌───────────────────────────────────────────▼──────────────┐
        │        Docker Compose Observability Stack                │
        │  Prometheus (:9090) │ Logstash (:8080) │ ES/Kibana       │
        └──────────────────────────────────────────────────────────┘
```

---

## 📂 Project Structure

```text
RealTime-Live-Quiz/
├── backend/
│   ├── config/             # MongoDB & Redis connection setup
│   ├── controllers/        # Auth & session controllers
│   ├── middlewares/        # JWT + Redis session middleware
│   ├── models/             # User, Quiz, and Log schemas
│   ├── queues/             # BullMQ queue definitions (timer, score, leaderboard, cleanup)
│   ├── routes/             # /api/auth, /api/quiz, /api/dashboard, /api/logs
│   ├── services/           # Redis, Logstash, and Monitoring services
│   ├── sockets/            # Socket.IO room & real-time quiz event handlers
│   ├── utils/              # Logger, Prometheus metrics, submission cleanup
│   ├── workers/            # BullMQ background workers
│   ├── .env.example        # Environment variable template
│   └── server.js           # Express + Socket.IO entry point
├── frontend/
│   └── src/
│       ├── api.js          # REST client
│       ├── socket.js       # Shared Socket.IO client
│       └── pages/          # Home, Auth, Teacher/Student Dashboards, QuizPlayer, LiveResults, MonitoringDashboard
├── monitoring/             # Prometheus & Logstash pipeline configs
├── docs/                   # Logstash, Prometheus, and sample payload docs
└── docker-compose.yml      # Redis, Prometheus, Elasticsearch, Logstash, Kibana
```

---

## ⚙️ Quick Start Guide

### 1. Prerequisites
- **Node.js 18+** & **npm**
- **MongoDB** (local or Atlas URI)
- **Redis** (standalone or via Docker Compose)
- **Docker & Docker Compose** *(recommended for Redis + Prometheus + ELK stack)*

### 2. Start Infrastructure (Redis & Monitoring Stack)
```bash
docker-compose up -d
```

### 3. Configure & Start Backend
```bash
cd backend
cp .env.example .env
# Edit .env and set JWT_SECRET, MONGO_URI, REDIS_HOST, REDIS_PORT
npm install
npm start
```
Backend runs on `http://localhost:5000` (metrics at `http://localhost:5000/metrics`).

### 4. Start Frontend
```bash
cd frontend
npm install
npm start
```
Frontend runs on `http://localhost:3000` (monitoring dashboard at `http://localhost:3000/monitoring`).

---

## 🔌 API & WebSocket Overview

| Group | Key Endpoints / Events | Purpose |
|-------|------------------------|---------|
| **Auth** | `POST /api/auth/register`, `/login`, `/logout` | Role-based JWT authentication + Redis session tracking |
| **Quizzes** | `POST /api/quiz`, `GET /api/quiz/code/:code`, `PATCH /api/quiz/:id/status` | Quiz CRUD, join-code lookup, live lifecycle |
| **Submissions** | `POST /api/quiz/:id/submit`, `/submit-single`, `GET /api/quiz/my-results` | Answer grading & result retrieval |
| **Monitoring** | `GET /api/dashboard/status`, `/metrics`, `/api/logs` | Prometheus, Elasticsearch, and service health telemetry |
| **Socket.IO** | `quiz:join`, `quiz:statusUpdate`, `quiz:question`, `quiz:answerUpdate` | Real-time room sync & live leaderboard updates |

---

## 👥 Team & Collaborators

This project was built collaboratively as a full-stack team engineering project:

- **Abhiram Konduri** ([@konduriabhiram29-ai](https://github.com/konduriabhiram29-ai)) — Collaborative full-stack engineering across Express/MongoDB REST APIs, Socket.IO real-time room & leaderboard synchronization, Redis/BullMQ worker queues, React frontend pages, Docker/Prometheus/ELK observability, and configuration hardening.
- **Ranith Kumar** ([@Ranith11](https://github.com/Ranith11)) — Collaborative full-stack engineering, queue/monitoring setup, and frontend integration.
- **Live Quiz Project Team** — Collaborative UI/UX, WebSocket synchronization, and observability testing.
