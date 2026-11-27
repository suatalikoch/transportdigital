'use client';

import React from 'react';
import { 
  ShieldCheck, 
  Scale, 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  Truck as TruckIcon, 
  User, 
  FileText, 
  QrCode,
  Gauge,
  ArrowRight
} from 'lucide-react';
import { useFleetStore } from '../../stores/useFleetStore';

interface GateInspectionModalProps {
  isOpen: boolean;
  type: 'GATE' | 'WIM';
  onClose: () => void;
}

export const GateInspectionModal: React.FC<GateInspectionModalProps> = ({
  isOpen,
  type,
  onClose
}) => {
  const trucks = useFleetStore((s) => s.trucks);
  const warehouses = useFleetStore((s) => s.warehouses);
  const packages = useFleetStore((s) => s.packages);
  const gateLogs = useFleetStore((s) => s.gateLogs);
  const activeSitePreset = useFleetStore((s) => s.activeSitePreset);
  const focusOnPackage = useFleetStore((s) => s.focusOnPackage);

  if (!isOpen) return null;

  const [gateX, , gateZ] = activeSitePreset.securityGatePosition || [-34, 0, 114];
  const [scaleX, , scaleZ] = activeSitePreset.wimScalePosition || [34, 0, 114];

  // Active truck in scan zone or fallback to primary inbound/outbound truck
  const activeTruck = type === 'GATE'
    ? (trucks.find((t) => Math.hypot(t.position3D[0] - gateX, t.position3D[2] - gateZ) < 18) || trucks[trucks.length - 1] || trucks[0])
    : (trucks.find((t) => Math.hypot(t.position3D[0] - scaleX, t.position3D[2] - scaleZ) < 18) || trucks[1] || trucks[0]);

  const originWh = warehouses.find((w) => w.id === activeTruck?.currentWarehouseId) || warehouses[0];
  const destWh = warehouses.find((w) => w.id === activeTruck?.destinationWarehouseId) || warehouses[1] || warehouses[0];
  const truckPackages = packages.filter((p) => p.truckId === activeTruck?.id);
  const grossWeightKg = (activeTruck?.tareWeightKg || 6500) + (activeTruck?.cargoWeightKg || 0);

  const isOverweightViolation = type === 'WIM' && activeTruck && activeTruck.cargoWeightKg > 24000;
  const maxLegalAxleLimitKg = 24000;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        style={{
          backdropFilter: 'blur(36px) saturate(200%)',
          WebkitBackdropFilter: 'blur(36px) saturate(200%)'
        }}
        className="relative w-full max-w-xl rounded-2xl bg-[#0b101b]/90 border border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.08)_inset] overflow-hidden text-slate-200 font-sans"
      >
        {/* Header Ribbon */}
        <div className={`px-6 py-4 flex items-center justify-between border-b ${type === 'GATE' ? 'border-sky-500/20 bg-sky-500/10' : isOverweightViolation ? 'border-rose-500/20 bg-rose-500/10' : 'border-emerald-500/20 bg-emerald-500/10'}`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${type === 'GATE' ? 'bg-sky-500/20 text-sky-400' : isOverweightViolation ? 'bg-rose-500/20 text-rose-400 animate-pulse' : 'bg-emerald-500/20 text-emerald-400'}`}>
              {type === 'GATE' ? <ShieldCheck className="w-5 h-5" /> : <Scale className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-sm font-semibold tracking-wide flex items-center gap-2">
                <span>{type === 'GATE' ? 'ANPR Smart Security Checkpoint' : 'Automated Weigh-in-Motion (WIM) Telemetry'}</span>
                {type === 'GATE' ? (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono">
                    CUSTOMS CLEARED
                  </span>
                ) : isOverweightViolation ? (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-mono flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> AXLE LOAD VIOLATION
                  </span>
                ) : (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> LEGAL LIMIT PASS
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                {type === 'GATE' ? 'Station ID: SEC-GATE-NORTH-01 • Lane #1' : 'Station ID: WIM-DYNAMIC-SCALE-02 • High-Speed Gantry'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5">
          {/* Active Tractor & Plate Snapshot */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <TruckIcon className="w-8 h-8 text-slate-400" />
              <div>
                <div className="text-xs text-slate-400">Inspected Tractor Unit</div>
                <div className="text-base font-bold text-white tracking-wide">{activeTruck?.model}</div>
                <div className="text-xs font-mono text-sky-400">{activeTruck?.plateNumber}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">Driver on Duty</div>
              <div className="text-sm font-semibold text-white flex items-center gap-1.5 justify-end">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>{activeTruck?.driver.name}</span>
              </div>
              <div className="text-[11px] font-mono text-slate-500">CDL: {activeTruck?.driver.licenseNumber}</div>
            </div>
          </div>

          {/* Type-Specific Detailed Inspection Readout */}
          {type === 'GATE' ? (
            /* ANPR & Electronic Manifest */
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                    <FileText className="w-3.5 h-3.5 text-sky-400" />
                    <span>Electronic Bill of Lading (e-BOL)</span>
                  </div>
                  <div className="text-xs font-mono text-sky-400 font-bold">
                    {activeTruck?.shipmentId} • {activeTruck?.carrierCompany}
                  </div>
                  <div className="text-xs text-white font-semibold flex items-center gap-1 flex-wrap">
                    <span>{activeTruck?.fromCompany}</span>
                    <ArrowRight className="w-3 h-3 text-sky-400" />
                    <span>{activeTruck?.toCompany}</span>
                  </div>
                  <div className="text-xs text-slate-400 flex items-center justify-between">
                    <span>Trailer Mode:</span>
                    <span className="font-mono text-emerald-400 font-semibold">
                      {activeTruck?.trailerLoadMode.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 flex items-center justify-between">
                    <span>Destination Hub:</span>
                    <span className="font-mono text-sky-400 flex items-center gap-1">
                      {activeTruck?.currentWarehouseId === 'city-outside-inbound' ? 'OUTSIDE' : originWh.code}{' '}
                      <ArrowRight className="w-2.5 h-2.5" /> {destWh.code}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                    <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Tonnage & Security Clearance</span>
                  </div>
                  <div className="font-mono text-sm font-bold text-emerald-400">
                    GROSS: {grossWeightKg.toLocaleString()} KG
                  </div>
                  <div className="text-[11px] font-mono text-slate-300 flex justify-between">
                    <span>Tare: {(activeTruck?.tareWeightKg || 6500).toLocaleString()} kg</span>
                    <span>Cargo: {(activeTruck?.cargoWeightKg || 0).toLocaleString()} kg</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Manifest: <strong className="text-white">{truckPackages.length} Trackable Packages</strong>
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">SEAL-EU-99120-OK • TIR Verified</div>
                </div>
              </div>

              {/* Trackable Packages on Board */}
              {truckPackages.length > 0 && (
                <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1.5 max-h-32 overflow-y-auto">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Manifest Packages ({truckPackages.length}) — Click to Track
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {truckPackages.map((pkg) => (
                      <button
                        key={pkg.id}
                        onClick={() => {
                          focusOnPackage(pkg.id);
                          onClose();
                        }}
                        className="text-left p-2 rounded-lg bg-white/5 hover:bg-sky-500/15 border border-white/5 hover:border-sky-500/30 transition-colors flex items-center justify-between text-[11px]"
                      >
                        <span className="font-mono font-bold text-sky-400">{pkg.id}</span>
                        <span className="font-mono text-slate-300">{pkg.weightKg} kg</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Gate Pass Logs */}
              {gateLogs.filter((l) => l.station === 'SECURITY_GATE').length > 0 && (
                <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1 max-h-24 overflow-y-auto">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Recent Gate Passes
                  </div>
                  {gateLogs
                    .filter((l) => l.station === 'SECURITY_GATE')
                    .slice(0, 3)
                    .map((log) => (
                      <div key={log.id} className="text-[11px] font-mono flex items-center justify-between text-slate-300">
                        <span>{log.timestamp} • {log.plateNumber}</span>
                        <span>{log.fromCompany} → {log.toCompany} ({log.grossWeightKg.toLocaleString()} kg)</span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          ) : (
            /* Weigh-in-Motion Axle Dynamics */
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400 flex items-center gap-1.5">
                    <Gauge className="w-4 h-4 text-amber-400" />
                    <span>Dynamic Axle Weight Measurement</span>
                  </span>
                  <span className={`text-base font-mono font-bold ${isOverweightViolation ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {activeTruck?.cargoWeightKg.toLocaleString()} KG
                  </span>
                </div>

                {/* Progress Visualizer */}
                <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden relative">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${isOverweightViolation ? 'bg-rose-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(100, ((activeTruck?.cargoWeightKg || 18000) / maxLegalAxleLimitKg) * 100)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Gross Tare: 6,400 KG</span>
                  <span>Gross Legal Limit: {maxLegalAxleLimitKg.toLocaleString()} KG</span>
                </div>
              </div>

              {isOverweightViolation && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-start gap-2.5 text-rose-300 text-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Bypass Divert Mandatory:</span> This combination exceeds highway axle tolerances. The vehicle has been flagged in telemetry and routed to secondary load adjustment bay.
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 bg-white/5 border-t border-white/5 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            {type === 'GATE' ? 'Gate Barrier Status: AUTO-RAISE AUTHORIZED' : 'Scale Sensors: DYNAMIC PIEZOELECTRIC BED OK'}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors"
          >
            Dismiss Telemetry
          </button>
        </div>
      </div>
    </div>
  );
};
