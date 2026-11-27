# Transport Digital

A real-time 3D transport and warehouse digital twin built with Next.js, React Three Fiber, Three.js, TypeScript, and Zustand.

## Features

- **Interactive 3D Digital Twin Viewport**: Real-time 3D logistics campus with warehouses, docking bays, interior racking, yard operations, security/weigh-in-motion (WIM) gates, skybridges, and highway road networks.
- **Vehicle Kinematics & Pathfinding**: Pure-pursuit steering with multi-ray obstacle avoidance, bicycle-model tractor kinematics, articulated fifth-wheel trailer physics, and reverse bay docking (`web/src/lib/vehiclePhysics.ts`).
- **Multi-Region Fleet & Hub Simulation**: Switch between Europe Central, North America, and Asia-Pacific divisions with live telemetry updates, package tracking, freight dispatch, and gate inspection logs.
- **Campus Layout Presets & GIS Surroundings**: Switch between site layout presets, customize layouts in 3D, and load surrounding map geometry via `/api/gis/surroundings`.
- **Live Telemetry Stream**: Server-Sent Events (`/api/telemetry/stream`) emitting ANPR gate scans, WIM axle weights, and cold-chain temperature pings.
- **Dark & Light Themes**: Frosted-glass UI supporting both dark and light modes.

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion, Lucide React
- **3D Engine**: Three.js, `@react-three/fiber`, `@react-three/drei`
- **State Management**: Zustand (`useFleetStore`)
- **Infrastructure (Optional Local Stack)**: Docker Compose configuration for Kafka/Zookeeper, RabbitMQ, PostgreSQL + TimescaleDB, Redis, and Elasticsearch (`docker-compose.yml`, `infra/init-scripts/01-init.sql`)

## Project Structure

```text
.
├── docker-compose.yml          # Local streaming, database, cache, and search stack
├── infra/
│   └── init-scripts/           # Database initialization SQL
├── web/                        # Next.js application
│   ├── db/schema.sql           # Relational & time-series schema
│   └── src/
│       ├── app/                # App Router pages & API routes (/api/gis, /api/sites, /api/telemetry)
│       ├── components/
│       │   ├── ui/             # HUD, inspector panel, drawers, dispatch & gate modals
│       │   └── viewport3d/     # Three.js / R3F 3D scene components
│       ├── data/               # Regional warehouse & fleet seed data
│       ├── lib/                # Vehicle kinematics & physics engine
│       ├── stores/             # Zustand global fleet & simulation store
│       └── types/              # Domain types, navigation, pathfinding, and layout presets
├── ARCHITECTURE.md             # System architecture notes
└── DESIGN.md                   # Visual design tokens and spacing system
```

## Getting Started

### Prerequisites

- Node.js 20+
- npm

### Run the Web Application

```bash
cd web
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build & Typecheck

```bash
cd web
npx tsc --noEmit
npm run build
```

### Optional: Start Local Infrastructure Services

```bash
docker compose up -d
```
