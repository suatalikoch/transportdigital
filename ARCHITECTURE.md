# ARCHITECTURE & TECHNOLOGY BLUEPRINT

## 1. System Vision & Objectives
An enterprise-grade, real-time Transport & Logistics Operational Control Tower featuring:
- Interactive **3D Digital Twin Viewport** (Warehouses, Docking Bays, Racks, Trucks, Forklifts, and Live Telemetry Markers).
- Real-time Global Fleet Telemetry & Geo-tracking.
- Unified Master Data (Warehouses, Fleets, Drivers, Consignments, Telematics).
- Resilient, decoupled event-driven microservices architecture avoiding bottlenecks and monolithic spaghetti.

---

## 2. Technology Stack Evaluation & Recommended Blueprint

### Frontend & 3D Interactive Client
- **Framework:** Next.js 14+ / React 19 (TypeScript strictly typed).
- **3D Engine:** Three.js with React Three Fiber (R3F) + Drei + Rapier (for raycasting, physics, bounding-box selection, and occlusion culling).
- **Styling & Design Tokens:** Tailwind CSS configured with strict token boundaries matching `DESIGN.md` (no arbitrary pixel classes permitted).
- **State Management:** Zustand (decoupled stores: `useViewportStore`, `useFleetStore`, `useTelemetryStore`, `useWarehouseStore`).
- **Real-time Stream Client:** WebSocket / Socket.io / SSE with Protobuf or typed JSON fallback.

---

### Ingestion & Stream Processing Layer
- **Ingress & API Gateway:** NGINX / Traefik with TLS termination, rate-limiting, and WebSocket reverse-proxying.
- **Message Broker & Event Streaming:**
  - **Apache Kafka:** High-throughput GPS telemetry ingestion (thousands of GPS pings/second from trucks, ELD sensors, temperature sensors).
  - **RabbitMQ:** Asynchronous transactional job orchestration (order assignment, driver notifications, automated dispatch triggers, email/SMS webhooks).
  - *Architectural Rationale:* Kafka handles distributed log streaming for sensor time-series; RabbitMQ handles complex routing, task queues, and dead-letter exchanges.

---

### Persistence Layer
- **PostgreSQL + TimescaleDB Extension:**
  - Core Relational Data: Warehouses, Bays, Drivers, Truck Registry, Manifests, SLA metrics.
  - TimescaleDB Hypertables: High-velocity spatio-temporal telemetry (lat, long, speed, fuel, engine temp, cargo temp).
- **Redis (Cluster):**
  - In-memory cache for ultra-fast 3D state snapshots (last known coordinate of 10,000 trucks served in <2ms).
  - Pub/Sub for local live web client notifications and distributed session cache.
- **Elasticsearch:**
  - Full-text search and faceted filtering over millions of waybills, drivers, cargo SKUs, shipment audit logs, and anomaly detection.

---

### Backend Microservices Architecture (Domain-Driven Design)
Clean Architecture with explicit separation of concerns:
```
/services
  ├── fleet-telemetry-service     (Go / Node.js - Ingests GPS/telematics from Kafka -> TimescaleDB + Redis)
  ├── warehouse-digital-twin-svc  (Node.js / Go - Manages 3D spatial layout, bays, rack coordinates)
  ├── dispatch-routing-service    (Python / Go - Geofencing, route optimization, OSRM/Valhalla integration)
  └── order-consignment-service   (NestJS / Go - Core business domain, PostgreSQL)
```

---

### Infrastructure, Orchestration & Observability
- **Containerization:** Docker multi-stage optimized images (distroless/alpine).
- **Orchestration:** Kubernetes (K8s) with Helm charts (Deployments, StatefulSets for brokers/DBs, HPA auto-scaling).
- **Monitoring & Metrics:** Prometheus scraping microservices metrics + Grafana enterprise dashboards (FPS metrics, Kafka consumer lag, GPS ingest rate).
- **Log Aggregation:** Fluentbit / Elasticsearch / Kibana.
- **CI/CD:** GitHub Actions / GitLab CI automated pipelines with linting, unit/integration testing, security scanning (Trivy), and container build verification.
