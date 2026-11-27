'use client';

import React, { useState } from 'react';
import {
  Bell,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Activity,
  X,
  ShieldAlert,
  UserCheck,
  Menu
} from 'lucide-react';
import { useFleetStore } from '../../stores/useFleetStore';

export const EnterpriseOperationsHUD: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const alerts = useFleetStore((s) => s.alerts);
  const dismissAlert = useFleetStore((s) => s.dismissAlert);
  const focusAlertEntity = useFleetStore((s) => s.focusAlertEntity);
  const userRole = useFleetStore((s) => s.userRole);
  const setUserRole = useFleetStore((s) => s.setUserRole);
  const warehouses = useFleetStore((s) => s.warehouses);

  const totalBays = warehouses.reduce((acc, w) => acc + w.dockingBays.length, 0);
  const occupiedBays = warehouses.reduce(
    (acc, w) => acc + w.dockingBays.filter((b) => b.isOccupied).length,
    0
  );
  const bayUtilizationPct = totalBays > 0 ? Math.round((occupiedBays / totalBays) * 100) : 0;

  return (
    <div className="absolute left-4 bottom-16 z-20 pointer-events-auto flex items-center gap-2 font-sans">
      {/* Collapsed 3-Line Menu Toggle Button */}
      <button
        onClick={() => {
          setIsExpanded(!isExpanded);
          if (isExpanded) setIsAlertsOpen(false);
        }}
        title={isExpanded ? 'Collapse Operations Bar' : 'Expand Operations & Exceptions'}
        className="glass-panel h-9 w-9 flex items-center justify-center shadow-md hover:bg-white/10 active:scale-95 transition-all relative"
      >
        {isExpanded ? <X className="w-4 h-4 text-slate-300" /> : <Menu className="w-4 h-4 text-slate-300" />}
        {!isExpanded && alerts.length > 0 && (
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-[#0b101b]" />
        )}
      </button>

      {/* Expanded Operations Bar */}
      {isExpanded && (
        <>
          {/* KPI & SLA Pill */}
      <div className="glass-panel h-9 px-3 flex items-center gap-3 text-xs shadow-md select-none">
        <div className="flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-sky-400" />
          <span className="opacity-70">Bay Util:</span>
          <span className="font-mono font-semibold text-white">{bayUtilizationPct}%</span>
        </div>

        <div className="w-px h-4 bg-white/10" />

        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-emerald-400" />
          <span className="opacity-70">Dwell SLA:</span>
          <span className="font-mono font-semibold text-emerald-400">14.2m</span>
        </div>

        <div className="w-px h-4 bg-white/10" />

        {/* Role-Based View Toggle */}
        <button
          onClick={() => setUserRole(userRole === 'OPS_DIRECTOR' ? 'YARD_MARSHALL' : 'OPS_DIRECTOR')}
          title="Switch Enterprise Role View"
          className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 transition-colors text-[11px] font-medium"
        >
          <UserCheck className="w-3 h-3 text-amber-400" />
          <span>{userRole === 'OPS_DIRECTOR' ? 'Ops Director' : 'Yard Marshall'}</span>
        </button>
      </div>

      {/* Exception & Alert Center Trigger */}
      <div className="relative">
        <button
          onClick={() => setIsAlertsOpen(!isAlertsOpen)}
          className={`glass-panel h-9 px-3 flex items-center gap-2 text-xs font-medium shadow-md transition-all ${
            alerts.length > 0 ? 'hover:bg-amber-500/15' : 'hover:bg-white/10'
          }`}
        >
          <Bell className={`w-3.5 h-3.5 ${alerts.length > 0 ? 'text-amber-400' : 'text-slate-400'}`} />
          <span>Exceptions</span>
          {alerts.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-mono text-[10px] font-bold">
              {alerts.length}
            </span>
          )}
        </button>

        {/* Alert Center Popover */}
        {isAlertsOpen && (
          <div
            style={{
              backdropFilter: 'blur(32px) saturate(190%)',
              WebkitBackdropFilter: 'blur(32px) saturate(190%)'
            }}
            className="absolute bottom-11 left-0 w-80 rounded-2xl bg-[#0b101b]/90 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.7)] p-2 text-xs text-slate-200 animate-in fade-in slide-in-from-bottom-2 duration-150"
          >
            <div className="px-2.5 py-1.5 border-b border-white/10 flex items-center justify-between">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                Enterprise Exception Center
              </span>
              <button
                onClick={() => setIsAlertsOpen(false)}
                className="p-1 rounded hover:bg-white/10 text-slate-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="max-h-64 overflow-y-auto py-1 space-y-1">
              {alerts.length === 0 ? (
                <div className="p-4 text-center text-slate-400 flex flex-col items-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <span>All terminal operations nominal.</span>
                </div>
              ) : (
                alerts.map((alert) => (
                  <div
                    key={alert.id}
                    onClick={() => {
                      focusAlertEntity(alert);
                      setIsAlertsOpen(false);
                    }}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 cursor-pointer transition-colors group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-semibold text-white">
                        <AlertTriangle
                          className={`w-3.5 h-3.5 shrink-0 ${
                            alert.severity === 'CRITICAL'
                              ? 'text-rose-400'
                              : alert.severity === 'WARNING'
                                ? 'text-amber-400'
                                : 'text-sky-400'
                          }`}
                        />
                        <span>{alert.title}</span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          dismissAlert(alert.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-white/10 text-slate-400"
                        title="Dismiss"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">{alert.message}</p>
                    <div className="text-[10px] font-mono text-sky-400 mt-1.5">
                      Click to locate in 3D &rarr; {alert.timestamp}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
        </>
      )}
    </div>
  );
};
