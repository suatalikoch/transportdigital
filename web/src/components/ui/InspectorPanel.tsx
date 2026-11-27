'use client';

import React from 'react';
import { useFleetStore } from '../../stores/useFleetStore';
import { 
  Building2, 
  Truck as TruckIcon, 
  User, 
  Gauge, 
  MapPin, 
  Thermometer, 
  Fuel, 
  Clock, 
  ShieldCheck, 
  X, 
  Crosshair,
  Maximize2,
  Minimize2,
  Boxes,
  Barcode,
  Wrench,
  Zap,
  Lock,
  Unlock
} from 'lucide-react';

export const InspectorPanel: React.FC = () => {
  const selectedEntity = useFleetStore((s) => s.selectedEntity);
  const selectEntity = useFleetStore((s) => s.selectEntity);
  const warehouses = useFleetStore((s) => s.warehouses);
  const trucks = useFleetStore((s) => s.trucks);
  const packages = useFleetStore((s) => s.packages);
  const focusOnWarehouse = useFleetStore((s) => s.focusOnWarehouse);
  const focusOnTruck = useFleetStore((s) => s.focusOnTruck);
  const focusOnPackage = useFleetStore((s) => s.focusOnPackage);
  const interiorWarehouseId = useFleetStore((s) => s.interiorWarehouseId);
  const enterWarehouseInterior = useFleetStore((s) => s.enterWarehouseInterior);
  const exitWarehouseInterior = useFleetStore((s) => s.exitWarehouseInterior);
  const selectedRackZone = useFleetStore((s) => s.selectedRackZone);
  const selectRackZone = useFleetStore((s) => s.selectRackZone);
  const toggleDockingBayMaintenance = useFleetStore((s) => s.toggleDockingBayMaintenance);
  const expediteDockingBayDeparture = useFleetStore((s) => s.expediteDockingBayDeparture);

  if (!selectedEntity && !selectedRackZone) {
    return null;
  }

  // WAREHOUSE INSPECTOR (OR RACK ZONE INSPECTOR)
  if (selectedEntity?.type === 'WAREHOUSE') {
    const wh = warehouses.find((w) => w.id === selectedEntity.id);
    if (!wh) return null;

    const occupancyRate = Math.round((wh.currentOccupancyUnits / wh.totalCapacityUnits) * 100);
    const isInteriorActive = interiorWarehouseId === wh.id;

    return (
      <aside className="absolute right-4 top-20 w-96 glass-panel-elevated p-5 z-20 pointer-events-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-current/10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-sky-500/20 border border-sky-500/40 rounded-md">
              <Building2 className="w-5 h-5 text-sky-500" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-mono tracking-widest text-sky-500 uppercase font-semibold">
                  {wh.code}
                </span>
                {wh.facilityType && (
                  <span className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${
                    wh.facilityType === 'BULK_RECEIVING'
                      ? 'bg-blue-500/20 text-blue-400'
                      : wh.facilityType === 'COLD_CHAIN_VAULT'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-purple-500/20 text-purple-400'
                  }`}>
                    {wh.facilityType.replace('_', ' ')}
                  </span>
                )}
              </div>
              <h3 className="text-base font-semibold tracking-tight">{wh.name}</h3>
            </div>
          </div>
          <button
            onClick={() => {
              if (isInteriorActive) exitWarehouseInterior();
              selectEntity(null);
            }}
            className="p-1 rounded-md opacity-60 hover:opacity-100 hover:bg-current/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Location & Quick Action */}
        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 opacity-80 font-medium">
            <MapPin className="w-3.5 h-3.5 opacity-60" />
            {wh.city}, {wh.country}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => focusOnWarehouse(wh.id)}
              className="glass-button px-2 py-1 text-xs text-sky-500 font-semibold"
            >
              Center View
            </button>
            <button
              onClick={() => isInteriorActive ? exitWarehouseInterior() : enterWarehouseInterior(wh.id)}
              className="glass-button px-2.5 py-1 text-xs font-semibold text-emerald-500 flex items-center gap-1 border-emerald-500/30"
            >
              {isInteriorActive ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit Interior</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Enter Interior 3D</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Selected Interior Rack Zone Card */}
        {selectedRackZone && isInteriorActive && (() => {
          const zonePackages = packages.filter(
            (p) => p.warehouseId === wh.id && p.rackZoneId === selectedRackZone && p.status === 'STORED_IN_RACK'
          );
          return (
            <div className="mt-4 p-3.5 glass-button border-sky-500/40 bg-sky-500/10 rounded-md">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono font-bold text-sky-400 flex items-center gap-1.5">
                  <Boxes className="w-3.5 h-3.5 text-sky-400" />
                  {selectedRackZone} ({zonePackages.length} Packages)
                </span>
                <button
                  onClick={() => selectRackZone(null)}
                  className="text-[10px] text-slate-400 hover:text-white"
                >
                  Clear
                </button>
              </div>
              {zonePackages.length > 0 ? (
                <div className="space-y-1.5 max-h-28 overflow-y-auto">
                  {zonePackages.map((zp) => (
                    <button
                      key={zp.id}
                      onClick={() => focusOnPackage(zp.id)}
                      className="w-full text-left p-1.5 rounded bg-black/20 hover:bg-sky-500/20 flex items-center justify-between text-[11px]"
                    >
                      <span className="font-mono font-bold text-sky-300">{zp.id} • S{zp.shelfLevel || 1}</span>
                      <span className="opacity-75 truncate max-w-[140px]">{zp.toCompany}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-xs opacity-70">No packages currently stored in {selectedRackZone}.</div>
              )}
            </div>
          );
        })()}

        {/* Metrics Cards */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="glass-card-item p-3">
            <span className="text-[11px] opacity-70 font-medium">Total Capacity</span>
            <p className="text-sm font-semibold mt-1">
              {wh.totalCapacityUnits.toLocaleString()} <span className="text-[10px] opacity-60 font-normal">units</span>
            </p>
          </div>
          <div className="glass-card-item p-3">
            <span className="text-[11px] opacity-70 font-medium">Active Fleet</span>
            <p className="text-sm font-semibold mt-1">
              {wh.activeTruckCount} <span className="text-[10px] text-emerald-500 font-normal">docked/assigned</span>
            </p>
          </div>
        </div>

        {/* Real-Time Inbound vs Outbound Stock Throughput */}
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div className="glass-card-item p-3 border-emerald-500/20 bg-emerald-500/5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
                Inbound Today
              </span>
            </div>
            <p className="text-sm font-bold text-emerald-400 mt-1">
              +{(wh.inboundUnitsToday || 0).toLocaleString()} <span className="text-[10px] opacity-70 font-normal">pallets</span>
            </p>
          </div>
          <div className="glass-card-item p-3 border-purple-500/20 bg-purple-500/5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-purple-400 font-medium flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-purple-400 inline-block animate-pulse" />
                Outbound Today
              </span>
            </div>
            <p className="text-sm font-bold text-purple-400 mt-1">
              -{(wh.outboundUnitsToday || 0).toLocaleString()} <span className="text-[10px] opacity-70 font-normal">pallets</span>
            </p>
          </div>
        </div>

        {/* Occupancy Progress Bar */}
        <div className="mt-4">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="opacity-80 font-medium">Storage Occupancy</span>
            <span className="font-semibold text-sky-500">{occupancyRate}%</span>
          </div>
          <div className="w-full bg-slate-500/20 rounded-full h-2 overflow-hidden border border-current/10">
            <div 
              className="bg-gradient-to-r from-sky-500 to-blue-600 h-2 rounded-full transition-all duration-500"
              style={{ width: `${occupancyRate}%` }}
            />
          </div>
        </div>

        {/* Docking Bays Real-Time State & Emergency Gate Controls */}
        <div className="mt-5 pt-4 border-t border-current/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs uppercase tracking-wider font-semibold opacity-80 flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-sky-400" />
              Docking Bays ({wh.dockingBays.length})
            </span>
            <span className="glass-pill px-2 py-0.5 text-[10px] text-emerald-500 font-semibold">
              {wh.dockingBays.filter(b => !b.isOccupied && !b.isMaintenanceLocked).length} Online
            </span>
          </div>

          <div className="space-y-2">
            {wh.dockingBays.map((bay) => (
              <div 
                key={bay.id}
                className={`glass-card-item p-2.5 flex items-center justify-between border transition-all ${
                  bay.isMaintenanceLocked 
                    ? 'border-red-500/40 bg-red-500/10' 
                    : bay.isOccupied 
                      ? 'border-amber-500/30' 
                      : 'border-emerald-500/20'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-mono font-bold">Bay #{bay.bayNumber}</span>
                    <span className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${
                      bay.isMaintenanceLocked
                        ? 'bg-red-500/20 text-red-400'
                        : bay.isOccupied
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-emerald-500/20 text-emerald-400'
                    }`}>
                      {bay.isMaintenanceLocked ? 'MAINTENANCE SEAL' : bay.isOccupied ? 'OCCUPIED' : 'READY'}
                    </span>
                  </div>
                  <p className="text-[10px] opacity-70 mt-0.5 font-mono">
                    {bay.isMaintenanceLocked 
                      ? 'Gate locked for inspection' 
                      : bay.isOccupied 
                        ? `Docked: ${bay.dockedTruckId}` 
                        : 'Awaiting truck approach'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {bay.isOccupied && (
                    <button
                      onClick={() => expediteDockingBayDeparture(wh.id, bay.id)}
                      title="Expedite Unload / Force Truck Departure"
                      className="p-1.5 rounded bg-sky-500/20 text-sky-400 hover:bg-sky-500/30 border border-sky-500/30 text-[10px] flex items-center gap-1"
                    >
                      <Zap className="w-3 h-3" />
                      <span>Expedite</span>
                    </button>
                  )}
                  <button
                    onClick={() => toggleDockingBayMaintenance(wh.id, bay.id)}
                    title={bay.isMaintenanceLocked ? "Unlock Bay Gate" : "Lock Gate for Maintenance"}
                    className={`p-1.5 rounded text-[10px] border flex items-center gap-1 ${
                      bay.isMaintenanceLocked
                        ? 'bg-red-500 text-white border-red-400'
                        : 'bg-current/10 opacity-70 hover:opacity-100 border-current/20'
                    }`}
                  >
                    {bay.isMaintenanceLocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                    <span>{bay.isMaintenanceLocked ? 'Unlock' : 'Lock'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    );
  }

  // PACKAGE INSPECTOR
  if (selectedEntity?.type === 'PACKAGE') {
    const pkg = packages.find((p) => p.id === selectedEntity.id);
    if (!pkg) return null;
    const assignedTruck = trucks.find((t) => t.id === pkg.truckId);
    const assignedWh = warehouses.find((w) => w.id === pkg.warehouseId);

    return (
      <aside className="absolute right-4 top-20 w-96 glass-panel-elevated p-5 z-20 pointer-events-auto max-h-[calc(100vh-7rem)] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-current/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-md border border-sky-500/40 bg-sky-500/20">
              <Boxes className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-mono font-bold text-sky-400">{pkg.id}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold">
                  {pkg.status.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="text-[11px] font-mono opacity-70">{pkg.trackingCode} • {pkg.shipmentId}</div>
            </div>
          </div>
          <button
            onClick={() => selectEntity(null)}
            className="p-1 rounded-md opacity-60 hover:opacity-100 hover:bg-current/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs font-semibold">{pkg.description}</span>
          <button
            onClick={() => focusOnPackage(pkg.id)}
            className="glass-button px-2.5 py-1 text-xs text-sky-400 font-semibold shrink-0 ml-2"
          >
            Locate 3D
          </button>
        </div>

        {/* Company & Tonnage Details */}
        <div className="mt-3 p-3 glass-card-item space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="opacity-70">From Company:</span>
            <span className="font-semibold text-right">{pkg.fromCompany}</span>
          </div>
          <div className="flex justify-between">
            <span className="opacity-70">To Company:</span>
            <span className="font-semibold text-emerald-400 text-right">{pkg.toCompany}</span>
          </div>
          <div className="flex justify-between">
            <span className="opacity-70">Weight / SKU:</span>
            <span className="font-mono">{pkg.weightKg.toLocaleString()} kg • {pkg.sku}</span>
          </div>
          <div className="flex justify-between">
            <span className="opacity-70">Handling Method:</span>
            <span className="font-mono text-amber-400">{pkg.handlingMethod.replace(/_/g, ' ')}</span>
          </div>
          {assignedTruck && (
            <div className="flex justify-between">
              <span className="opacity-70">Truck / Driver:</span>
              <button
                onClick={() => focusOnTruck(assignedTruck.id)}
                className="font-mono text-sky-400 hover:underline"
              >
                {assignedTruck.plateNumber} ({assignedTruck.driver.name})
              </button>
            </div>
          )}
          {assignedWh && (
            <div className="flex justify-between">
              <span className="opacity-70">Warehouse Rack:</span>
              <span className="font-mono text-purple-400">
                {assignedWh.code} • {pkg.rackZoneId || 'Staging'} (Shelf {pkg.shelfLevel || 1})
              </span>
            </div>
          )}
        </div>

        {/* Chain-of-Custody Timeline */}
        <div className="mt-4">
          <div className="text-[11px] uppercase tracking-wider font-semibold opacity-75 mb-2">
            Package Tracking Timeline
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {[...pkg.history].reverse().map((ev, idx) => (
              <div key={idx} className="glass-card-item p-2.5 text-[11px] border-l-2 border-sky-500">
                <div className="flex items-center justify-between font-mono">
                  <span className="font-bold text-sky-400">{ev.status.replace(/_/g, ' ')}</span>
                  <span className="opacity-60">{ev.timestamp}</span>
                </div>
                <div className="opacity-90 mt-0.5">{ev.note}</div>
                <div className="opacity-60 font-mono mt-0.5 text-[10px]">
                  {ev.location} • {ev.actor}
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    );
  }

  // TRUCK & DRIVER INSPECTOR
  if (selectedEntity?.type === 'TRUCK') {
    const truck = trucks.find((t) => t.id === selectedEntity.id);
    if (!truck) return null;
    const truckPackages = packages.filter((p) => p.truckId === truck.id);
    const grossKg = (truck.tareWeightKg || 6500) + truck.cargoWeightKg;

    return (
      <aside className="absolute right-4 top-20 w-96 glass-panel-elevated p-5 z-20 pointer-events-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-current/10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 border border-emerald-500/40 rounded-md">
              <TruckIcon className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold glass-pill px-2 py-0.5">
                  {truck.plateNumber}
                </span>
                <span className="glass-pill px-2 py-0.5 text-[10px] text-emerald-500 font-semibold">
                  {truck.status}
                </span>
                <span className={`glass-pill px-2 py-0.5 text-[10px] font-semibold ${
                  truck.operationType === 'INBOUND_REPLENISHMENT' 
                    ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' 
                    : 'text-purple-400 border-purple-500/30 bg-purple-500/10'
                }`}>
                  {truck.operationType === 'INBOUND_REPLENISHMENT' ? 'INBOUND' : 'OUTBOUND'}
                </span>
              </div>
              <h3 className="text-xs opacity-80 mt-1 font-medium">{truck.model}</h3>
            </div>
          </div>
          <button
            onClick={() => selectEntity(null)}
            className="p-1 rounded-md opacity-60 hover:opacity-100 hover:bg-current/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Button */}
        <div className="mt-3 flex justify-end">
          <button
            onClick={() => focusOnTruck(truck.id)}
            className="glass-button px-2.5 py-1 text-xs text-emerald-500 font-semibold"
          >
            Track in 3D View
          </button>
        </div>

        {/* Telemetry Sensor Dashboard */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          <div className="glass-card-item p-2.5 text-center">
            <Gauge className="w-4 h-4 text-sky-400 mx-auto mb-1" />
            <span className="text-[10px] opacity-70 block font-medium">Speed Flow</span>
            <span className={`text-xs font-mono font-bold ${
              truck.telemetry.speedKmh > 70 
                ? 'text-emerald-400' 
                : truck.telemetry.speedKmh > 20 
                  ? 'text-amber-400' 
                  : 'text-red-400'
            }`}>
              {truck.telemetry.speedKmh} km/h
            </span>
          </div>

          <div className="glass-card-item p-2.5 text-center">
            <Fuel className="w-4 h-4 text-amber-500 mx-auto mb-1" />
            <span className="text-[10px] opacity-70 block font-medium">Fuel Tank</span>
            <span className="text-xs font-mono font-bold">{truck.telemetry.fuelPercent}%</span>
          </div>

          <div className="glass-card-item p-2.5 text-center">
            <Thermometer className="w-4 h-4 text-emerald-500 mx-auto mb-1" />
            <span className="text-[10px] opacity-70 block font-medium">Cargo Temp</span>
            <span className="text-xs font-mono font-bold">
              {truck.telemetry.cargoTempCelsius !== undefined ? `${truck.telemetry.cargoTempCelsius}°C` : 'Amb'}
            </span>
          </div>
        </div>

        {/* Assigned Driver Details */}
        <div className="mt-4 p-3 glass-card-item">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] uppercase tracking-wider font-semibold opacity-80 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-sky-500" />
              Assigned Driver
            </span>
            <span className="text-[11px] text-emerald-500 flex items-center gap-1 font-semibold">
              <ShieldCheck className="w-3 h-3" />
              {truck.driver.safetyRating} / 5.0 Rating
            </span>
          </div>
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>{truck.driver.name}</span>
            <span className="opacity-70 font-mono text-[11px]">{truck.driver.contactNumber}</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] opacity-75 mt-1">
            <Clock className="w-3 h-3" />
            <span>Duty Time: {truck.driver.hoursOnDuty}h (SLA Compliant)</span>
          </div>
        </div>

        {/* Manifest & Trackable Packages */}
        <div className="mt-3 p-3 glass-card-item space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider font-semibold opacity-70">
              Shipment {truck.shipmentId} • {truck.carrierCompany}
            </span>
            <span className="text-[10px] font-mono font-bold text-sky-400">
              {truck.trailerLoadMode.replace(/_/g, ' ')}
            </span>
          </div>
          <div className="text-[11px] font-semibold">
            {truck.fromCompany} &rarr; <span className="text-emerald-400">{truck.toCompany}</span>
          </div>
          <p className="text-xs opacity-85">{truck.cargoDescription}</p>
          <div className="flex items-center justify-between text-[11px] font-mono opacity-80">
            <span>Tare: {(truck.tareWeightKg || 6500).toLocaleString()} kg</span>
            <span>Cargo: {truck.cargoWeightKg.toLocaleString()} kg</span>
            <span className="text-sky-400 font-bold">Gross: {grossKg.toLocaleString()} kg</span>
          </div>

          {truck.activeTransferPackageId && (
            <div className="pt-1.5">
              <div className="flex justify-between text-[10px] font-mono text-amber-400 mb-1">
                <span>Transferring {truck.activeTransferPackageId}</span>
                <span>{Math.round((truck.transferStepProgress || 0) * 100)}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-150"
                  style={{ width: `${Math.round((truck.transferStepProgress || 0) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {truckPackages.length > 0 && (
            <div className="pt-2 border-t border-current/10 space-y-1 max-h-28 overflow-y-auto">
              <div className="text-[10px] uppercase tracking-wider opacity-60 font-semibold">
                Trackable Packages ({truckPackages.length})
              </div>
              {truckPackages.map((tp) => (
                <button
                  key={tp.id}
                  onClick={() => focusOnPackage(tp.id)}
                  className="w-full text-left px-2 py-1 rounded bg-white/5 hover:bg-sky-500/20 flex items-center justify-between text-[11px] font-mono"
                >
                  <span className="text-sky-400 font-bold">{tp.id}</span>
                  <span className="opacity-75">{tp.status.replace(/_/g, ' ')}</span>
                  <span>{tp.weightKg} kg</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Kafka stream watermark */}
        <div className="mt-3 text-[10px] opacity-60 font-mono flex items-center justify-between">
          <span>Ingest Stream:</span>
          <span>{truck.telemetry.lastPingTimestamp}</span>
        </div>
      </aside>
    );
  }

  return null;
};
