'use client';

import React from 'react';
import { useFleetStore } from '../../stores/useFleetStore';
import { 
  Building2, 
  Truck as TruckIcon, 
  MapPin, 
  Gauge, 
  Fuel, 
  User, 
  ShieldCheck, 
  ExternalLink 
} from 'lucide-react';

export const FleetTabDrawer: React.FC = () => {
  const activeTab = useFleetStore((s) => s.activeTab);
  const warehouses = useFleetStore((s) => s.warehouses);
  const trucks = useFleetStore((s) => s.trucks);
  const focusOnWarehouse = useFleetStore((s) => s.focusOnWarehouse);
  const focusOnTruck = useFleetStore((s) => s.focusOnTruck);

  if (activeTab === '3d-twin') {
    return (
      <div className="absolute left-4 bottom-4 z-20 pointer-events-auto">
        <div className="glass-panel h-9 px-3 flex items-center gap-4 shadow-md">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            <span className="text-xs font-semibold">{warehouses.length} Hubs</span>
          </div>

          <div className="w-px h-3.5 bg-white/10" />

          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]" />
            <span className="text-xs font-semibold">{trucks.length} Trucks Live</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute left-4 top-20 bottom-4 w-96 glass-panel-elevated p-5 z-20 pointer-events-auto flex flex-col overflow-hidden">
      <div className="pb-3 border-b border-white/10 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight capitalize">
          {activeTab.replace('-', ' ')}
        </h2>
        <span className="px-2 py-0.5 rounded-full text-[10px] bg-sky-500/15 text-sky-400 font-mono font-semibold">
          {activeTab === 'fleet-tracking' && `${trucks.length} Units`}
          {activeTab === 'warehouses' && `${warehouses.length} Facilities`}
          {activeTab === 'drivers' && `${trucks.length} Active`}
          {activeTab === 'telematics' && 'Kafka Stream'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto mt-4 space-y-3 pr-1">
        {/* TRUCK FLEET TAB */}
        {activeTab === 'fleet-tracking' && (
          trucks.map((truck) => (
            <div 
              key={truck.id}
              onClick={() => focusOnTruck(truck.id)}
              className="glass-card-item p-4 cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md glass-pill">
                    {truck.plateNumber}
                  </span>
                  <span className="text-[10px] text-emerald-500 glass-pill px-2 py-0.5 font-semibold">
                    {truck.status}
                  </span>
                  <span className={`text-[10px] glass-pill px-2 py-0.5 font-semibold ${
                    truck.operationType === 'INBOUND_REPLENISHMENT' 
                      ? 'text-emerald-400 border-emerald-500/30' 
                      : 'text-purple-400 border-purple-500/30'
                  }`}>
                    {truck.operationType === 'INBOUND_REPLENISHMENT' ? 'INBOUND' : 'OUTBOUND'}
                  </span>
                </div>
                <button className="text-sky-500 hover:underline flex items-center gap-1 text-xs font-semibold">
                  <span>3D Track</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>

              <div className="text-xs font-semibold">{truck.model}</div>
              <p className="text-[11px] opacity-75 mt-1 line-clamp-1">{truck.cargoDescription}</p>

              <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-current/10 text-[11px]">
                <span className="flex items-center gap-1 font-medium">
                  <Gauge className="w-3 h-3 text-sky-500" />
                  {truck.telemetry.speedKmh} km/h
                </span>
                <span className="flex items-center gap-1 font-medium">
                  <Fuel className="w-3 h-3 text-amber-500" />
                  {truck.telemetry.fuelPercent}% Fuel
                </span>
                <span className="flex items-center gap-1 opacity-75">
                  <User className="w-3 h-3" />
                  {truck.driver.name.split(' ')[0]}
                </span>
              </div>
            </div>
          ))
        )}

        {/* WAREHOUSES TAB */}
        {activeTab === 'warehouses' && (
          warehouses.map((wh) => (
            <div
              key={wh.id}
              onClick={() => focusOnWarehouse(wh.id)}
              className="glass-card-item p-4 cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono font-semibold text-sky-500">{wh.code}</span>
                <button className="text-sky-500 hover:underline flex items-center gap-1 text-xs font-semibold">
                  <span>Inspect</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>

              <h3 className="text-sm font-semibold">{wh.name}</h3>
              <span className="text-xs opacity-75 flex items-center gap-1 mt-1">
                <MapPin className="w-3 h-3 opacity-60" />
                {wh.city}, {wh.country}
              </span>

              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="opacity-75">Capacity</span>
                <span className="font-semibold">
                  {wh.currentOccupancyUnits.toLocaleString()} / {wh.totalCapacityUnits.toLocaleString()}
                </span>
              </div>
            </div>
          ))
        )}

        {/* DRIVERS TAB */}
        {activeTab === 'drivers' && (
          trucks.map((truck) => (
            <div
              key={truck.driver.id}
              className="glass-card-item p-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold">{truck.driver.name}</h4>
                  <span className="text-[11px] opacity-70 font-mono">
                    Licence: {truck.driver.licenseNumber}
                  </span>
                </div>
                <span className="glass-pill px-2.5 py-1 text-xs text-emerald-500 flex items-center gap-1 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {truck.driver.safetyRating}
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-current/10 flex items-center justify-between text-xs">
                <span>Vehicle: <strong className="font-mono">{truck.plateNumber}</strong></span>
                <span>Duty: <strong>{truck.driver.hoursOnDuty}h</strong></span>
              </div>
            </div>
          ))
        )}

        {/* TELEMATICS & KAFKA STREAM TAB */}
        {activeTab === 'telematics' && (
          <div className="space-y-3 font-mono text-xs">
            <div className="p-3 glass-card-item border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
              <span className="block text-[10px] opacity-75 uppercase tracking-widest font-semibold">
                Ingest Cluster Status
              </span>
              <p className="mt-1 font-sans text-xs opacity-90">
                Connected to Kafka Broker (`fleet.telemetry.v1`) with TimescaleDB Hypertable sync enabled.
              </p>
            </div>

            {trucks.map((truck) => (
              <div key={truck.id} className="p-3 glass-card-item">
                <div className="flex justify-between text-sky-500 mb-1 font-semibold">
                  <span>TRK: {truck.plateNumber}</span>
                  <span className="text-emerald-500">ACK 200</span>
                </div>
                <div className="text-[11px] opacity-75 space-y-0.5">
                  <div>LAT: {truck.telemetry.latitude} | LON: {truck.telemetry.longitude}</div>
                  <div>SPEED: {truck.telemetry.speedKmh} km/h | HEADING: {truck.telemetry.headingDegrees}°</div>
                  <div>STREAM: {truck.telemetry.lastPingTimestamp}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
