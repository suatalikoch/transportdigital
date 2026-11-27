-- Enterprise Logistics Digital Twin: PostgreSQL + PostGIS Spatial Schema
-- Supports unlimited multi-tenant sites, 3D building footprints, directed road graphs, and GPS telemetry.

CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Enterprise Sites / Campuses
CREATE TABLE sites (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  region_id VARCHAR(32) NOT NULL,
  badge VARCHAR(64),
  description TEXT,
  ground_width_m DOUBLE PRECISION NOT NULL DEFAULT 150,
  ground_depth_m DOUBLE PRECISION NOT NULL DEFAULT 180,
  has_skybridges BOOLEAN NOT NULL DEFAULT TRUE,
  security_gate_geom GEOMETRY(PointZ, 4326),
  wim_scale_geom GEOMETRY(PointZ, 4326),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Warehouses & Specialized Facilities
CREATE TABLE warehouses (
  id VARCHAR(64) PRIMARY KEY,
  site_id VARCHAR(64) NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  code VARCHAR(32) NOT NULL,
  name VARCHAR(128) NOT NULL,
  city VARCHAR(64) NOT NULL,
  country VARCHAR(64) NOT NULL,
  facility_type VARCHAR(32) NOT NULL, -- BULK_RECEIVING | COLD_CHAIN_VAULT | CROSS_DOCK_EXPRESS
  footprint GEOMETRY(Polygon, 4326),
  local_x DOUBLE PRECISION NOT NULL,
  local_y DOUBLE PRECISION NOT NULL DEFAULT 0,
  local_z DOUBLE PRECISION NOT NULL,
  width_m DOUBLE PRECISION NOT NULL,
  height_m DOUBLE PRECISION NOT NULL,
  depth_m DOUBLE PRECISION NOT NULL,
  color_hex VARCHAR(16) NOT NULL DEFAULT '#007AFF',
  total_capacity_units INTEGER NOT NULL DEFAULT 80000
);

-- 3. Docking Bays
CREATE TABLE docking_bays (
  id VARCHAR(64) PRIMARY KEY,
  warehouse_id VARCHAR(64) NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  bay_number INTEGER NOT NULL,
  operation_mode VARCHAR(32) NOT NULL DEFAULT 'INBOUND_UNLOAD',
  is_maintenance_locked BOOLEAN NOT NULL DEFAULT FALSE
);

-- 4. Directed Road Graph (for A* / Dijkstra Routing)
CREATE TABLE road_nodes (
  id VARCHAR(64) PRIMARY KEY,
  site_id VARCHAR(64) NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  node_type VARCHAR(32) NOT NULL, -- INTERSECTION | GATE | SCALE | APRON | HIGHWAY_ENTRY | HIGHWAY_EXIT
  local_x DOUBLE PRECISION NOT NULL,
  local_z DOUBLE PRECISION NOT NULL,
  geom GEOMETRY(Point, 4326)
);

CREATE TABLE road_edges (
  id SERIAL PRIMARY KEY,
  site_id VARCHAR(64) NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  from_node_id VARCHAR(64) NOT NULL REFERENCES road_nodes(id) ON DELETE CASCADE,
  to_node_id VARCHAR(64) NOT NULL REFERENCES road_nodes(id) ON DELETE CASCADE,
  speed_limit_kmh INTEGER NOT NULL DEFAULT 60,
  bidirectional BOOLEAN NOT NULL DEFAULT FALSE
);

-- 5. Real-Time Vehicle Telemetry Events (Partitionable by timestamp)
CREATE TABLE telemetry_events (
  id BIGSERIAL PRIMARY KEY,
  site_id VARCHAR(64) NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  truck_id VARCHAR(64) NOT NULL,
  event_type VARCHAR(32) NOT NULL, -- GPS_PING | GATE_ANPR_SCAN | WIM_AXLE_WEIGHT | BAY_DOOR_EVENT
  speed_kmh DOUBLE PRECISION,
  cargo_weight_kg DOUBLE PRECISION,
  cargo_temp_c DOUBLE PRECISION,
  position_geom GEOMETRY(PointZ, 4326),
  payload JSONB,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_telemetry_site_time ON telemetry_events (site_id, recorded_at DESC);
CREATE INDEX idx_warehouses_footprint ON warehouses USING GIST (footprint);
