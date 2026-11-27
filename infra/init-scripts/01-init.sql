-- -----------------------------------------------------------------------------
-- TRANSPORT DIGITAL INITIAL SCHEMA (PostgreSQL 16 + TimescaleDB)
-- -----------------------------------------------------------------------------

CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;
CREATE EXTENSION IF NOT EXISTS postgis CASCADE;

-- 1. Warehouses Master Table
CREATE TABLE IF NOT EXISTS warehouses (
    id VARCHAR(64) PRIMARY KEY,
    code VARCHAR(32) NOT NULL UNIQUE,
    name VARCHAR(128) NOT NULL,
    city VARCHAR(64) NOT NULL,
    country VARCHAR(64) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    total_capacity_units INT NOT NULL,
    current_occupancy_units INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Docking Bays
CREATE TABLE IF NOT EXISTS docking_bays (
    id VARCHAR(64) PRIMARY KEY,
    warehouse_id VARCHAR(64) REFERENCES warehouses(id) ON DELETE CASCADE,
    bay_number INT NOT NULL,
    is_occupied BOOLEAN DEFAULT FALSE,
    docked_truck_id VARCHAR(64),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Trucks & Drivers
CREATE TABLE IF NOT EXISTS drivers (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    license_number VARCHAR(64) NOT NULL UNIQUE,
    safety_rating NUMERIC(3, 2) DEFAULT 5.0,
    hours_on_duty NUMERIC(4, 1) DEFAULT 0.0,
    contact_number VARCHAR(32) NOT NULL
);

CREATE TABLE IF NOT EXISTS trucks (
    id VARCHAR(64) PRIMARY KEY,
    plate_number VARCHAR(32) NOT NULL UNIQUE,
    model VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL,
    assigned_driver_id VARCHAR(64) REFERENCES drivers(id),
    current_warehouse_id VARCHAR(64) REFERENCES warehouses(id),
    destination_warehouse_id VARCHAR(64) REFERENCES warehouses(id),
    cargo_weight_kg NUMERIC(10, 2) NOT NULL,
    max_weight_kg NUMERIC(10, 2) NOT NULL,
    cargo_description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TimescaleDB Telemetry Hypertable (High-velocity GPS pings from Kafka)
CREATE TABLE IF NOT EXISTS truck_telemetry (
    time TIMESTAMPTZ NOT NULL,
    truck_id VARCHAR(64) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    speed_kmh NUMERIC(5, 2) NOT NULL,
    fuel_percent NUMERIC(4, 1) NOT NULL,
    engine_temp_celsius NUMERIC(5, 2) NOT NULL,
    cargo_temp_celsius NUMERIC(5, 2),
    heading_degrees INT NOT NULL
);

-- Convert to TimescaleDB Hypertable partitioned by time
SELECT create_hypertable('truck_telemetry', 'time', if_not_exists => TRUE);
CREATE INDEX IF NOT EXISTS idx_truck_telemetry_truck_time ON truck_telemetry (truck_id, time DESC);
