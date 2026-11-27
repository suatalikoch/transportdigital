'use client';

import React, { useMemo, useState } from 'react';
import {
  Package,
  Search,
  X,
  ArrowRight,
  Crosshair,
  Truck as TruckIcon,
  Building2,
  ShieldCheck,
  Forklift,
  User
} from 'lucide-react';
import { useFleetStore } from '../../stores/useFleetStore';
import { PackageStatus } from '../../types/transport';

const STATUS_FILTERS: { id: string; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'MOVING', label: 'Transferring' },
  { id: 'IN_TRANSIT', label: 'On Truck' },
  { id: 'STORED_IN_RACK', label: 'In Rack' },
  { id: 'DEPARTED', label: 'Departed' }
];

function getStatusBadge(status: PackageStatus): { label: string; cls: string } {
  switch (status) {
    case 'AT_SECURITY_GATE':
      return { label: 'AT GATE', cls: 'bg-sky-500/20 text-sky-400' };
    case 'UNLOADING_FROM_TRUCK':
    case 'MOVING_TO_RACK':
      return { label: 'UNLOADING', cls: 'bg-emerald-500/20 text-emerald-400 animate-pulse' };
    case 'PICKING_FROM_RACK':
    case 'LOADING_TO_TRUCK':
      return { label: 'LOADING', cls: 'bg-amber-500/20 text-amber-400 animate-pulse' };
    case 'STORED_IN_RACK':
      return { label: 'IN RACK', cls: 'bg-purple-500/20 text-purple-400' };
    case 'ON_OUTBOUND_TRUCK':
    case 'ON_INBOUND_TRUCK':
      return { label: 'ON TRUCK', cls: 'bg-blue-500/20 text-blue-400' };
    case 'DEPARTED':
      return { label: 'DEPARTED', cls: 'bg-slate-500/20 text-slate-400' };
  }
}

export const PackageTrackerDrawer: React.FC = () => {
  const isOpen = useFleetStore((s) => s.isPackageTrackerOpen);
  const setOpen = useFleetStore((s) => s.setPackageTrackerOpen);
  const packages = useFleetStore((s) => s.packages);
  const trucks = useFleetStore((s) => s.trucks);
  const warehouses = useFleetStore((s) => s.warehouses);
  const focusOnPackage = useFleetStore((s) => s.focusOnPackage);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return packages.filter((p) => {
      if (filter === 'MOVING') {
        if (
          p.status !== 'UNLOADING_FROM_TRUCK' &&
          p.status !== 'MOVING_TO_RACK' &&
          p.status !== 'PICKING_FROM_RACK' &&
          p.status !== 'LOADING_TO_TRUCK'
        ) {
          return false;
        }
      } else if (filter === 'IN_TRANSIT') {
        if (
          p.status !== 'ON_INBOUND_TRUCK' &&
          p.status !== 'AT_SECURITY_GATE' &&
          p.status !== 'ON_OUTBOUND_TRUCK'
        ) {
          return false;
        }
      } else if (filter !== 'ALL' && p.status !== filter) {
        return false;
      }

      if (!q) return true;
      const truck = trucks.find((t) => t.id === p.truckId);
      return (
        p.id.toLowerCase().includes(q) ||
        p.trackingCode.toLowerCase().includes(q) ||
        p.shipmentId.toLowerCase().includes(q) ||
        p.fromCompany.toLowerCase().includes(q) ||
        p.toCompany.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (truck?.plateNumber.toLowerCase().includes(q) ?? false)
      );
    });
  }, [packages, trucks, query, filter]);

  if (!isOpen) return null;

  return (
    <aside className="absolute left-4 top-20 bottom-20 w-[420px] glass-panel-elevated z-30 pointer-events-auto flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-current/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-sky-500/20 border border-sky-500/30 text-sky-400">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight">Live Package Tracker</h2>
            <p className="text-[11px] opacity-65 font-mono">
              {packages.length} Trackable Units • Real-Time Chain of Custody
            </p>
          </div>
        </div>
        <button
          onClick={() => setOpen(false)}
          className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-current/10 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search & Filter */}
      <div className="p-3 border-b border-current/10 space-y-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 opacity-50 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search PKG ID, waybill, company, or plate..."
            className="w-full glass-card-item pl-8 pr-3 py-2 text-xs outline-none bg-transparent border border-current/10 rounded-lg"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors ${
                filter === f.id
                  ? 'bg-sky-500 text-white'
                  : 'bg-current/5 opacity-70 hover:opacity-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Package List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {filtered.map((pkg) => {
          const badge = getStatusBadge(pkg.status);
          const truck = trucks.find((t) => t.id === pkg.truckId);
          const wh = warehouses.find((w) => w.id === pkg.warehouseId);

          return (
            <div
              key={pkg.id}
              onClick={() => focusOnPackage(pkg.id)}
              className="glass-card-item p-3 cursor-pointer hover:border-sky-500/40 border border-transparent transition-all space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: pkg.color }}
                  />
                  <span className="text-xs font-mono font-bold text-sky-400">{pkg.id}</span>
                  <span className="text-[10px] font-mono opacity-60">{pkg.shipmentId}</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-semibold ${badge.cls}`}>
                  {badge.label}
                </span>
              </div>

              <div className="text-xs font-medium truncate">{pkg.description}</div>

              <div className="flex items-center gap-1.5 text-[11px] opacity-80">
                <span className="truncate max-w-[140px]">{pkg.fromCompany}</span>
                <ArrowRight className="w-3 h-3 text-sky-400 shrink-0" />
                <span className="truncate max-w-[140px]">{pkg.toCompany}</span>
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono opacity-70 pt-1 border-t border-current/10">
                <div className="flex items-center gap-2">
                  {truck && (
                    <span className="flex items-center gap-1">
                      <TruckIcon className="w-3 h-3 text-emerald-400" />
                      {truck.plateNumber}
                    </span>
                  )}
                  {wh && (
                    <span className="flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-purple-400" />
                      {wh.code} {pkg.rackZoneId ? `• ${pkg.rackZoneId}` : ''}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span>{pkg.weightKg} kg</span>
                  <span className="text-sky-400 flex items-center gap-0.5">
                    {pkg.handlingMethod === 'ELECTRIC_FORKLIFT' ? (
                      <Forklift className="w-3 h-3" />
                    ) : (
                      <User className="w-3 h-3" />
                    )}
                  </span>
                  <Crosshair className="w-3 h-3 text-sky-400" />
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-10 text-xs opacity-60">
            <ShieldCheck className="w-6 h-6 mx-auto mb-2 opacity-40" />
            No packages match your filter.
          </div>
        )}
      </div>
    </aside>
  );
};
