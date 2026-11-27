'use client';

import React, { useEffect, useRef } from 'react';
import { 
  Building2, 
  Truck as TruckIcon, 
  Compass, 
  Send, 
  Eye, 
  Maximize2, 
  RotateCcw, 
  ShieldCheck, 
  Scale, 
  Sparkles,
  Layers,
  ChevronRight
} from 'lucide-react';
import { useFleetStore } from '../../stores/useFleetStore';

export interface ContextMenuState {
  isOpen: boolean;
  x: number;
  y: number;
  targetEntity?: {
    type: 'WAREHOUSE' | 'TRUCK' | 'SECURITY' | 'SCALE' | 'GROUND';
    id?: string;
    name?: string;
  };
}

interface ViewportContextMenuProps {
  menuState: ContextMenuState;
  onClose: () => void;
  onOpenGateModal?: () => void;
  onOpenScaleModal?: () => void;
}

export const ViewportContextMenu: React.FC<ViewportContextMenuProps> = ({
  menuState,
  onClose,
  onOpenGateModal,
  onOpenScaleModal
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const warehouses = useFleetStore((s) => s.warehouses);
  const trucks = useFleetStore((s) => s.trucks);
  const selectEntity = useFleetStore((s) => s.selectEntity);
  const setCameraPreset = useFleetStore((s) => s.setCameraPreset);
  const setCameraTarget = useFleetStore((s) => s.setCameraTarget);
  const resetCamera = useFleetStore((s) => s.resetCamera);
  const enterWarehouseInterior = useFleetStore((s) => s.enterWarehouseInterior);
  const setDispatcherOpen = useFleetStore((s) => s.setDispatcherOpen);
  const toggleSimulation = useFleetStore((s) => s.toggleSimulation);
  const isSimulating = useFleetStore((s) => s.isSimulating);

  // Close on outside click or escape key
  useEffect(() => {
    if (!menuState.isOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuState.isOpen, onClose]);

  if (!menuState.isOpen) return null;

  // Screen bounding adjustment
  const menuWidth = 240;
  const menuHeight = 310;
  const adjustedX = Math.min(menuState.x, window.innerWidth - menuWidth - 12);
  const adjustedY = Math.min(menuState.y, window.innerHeight - menuHeight - 12);

  const entity = menuState.targetEntity;
  const targetWarehouse = entity?.type === 'WAREHOUSE' && entity.id ? warehouses.find((w) => w.id === entity.id) : null;
  const targetTruck = entity?.type === 'TRUCK' && entity.id ? trucks.find((t) => t.id === entity.id) : null;

  return (
    <div
      ref={menuRef}
      style={{
        left: `${adjustedX}px`,
        top: `${adjustedY}px`,
        backdropFilter: 'blur(32px) saturate(190%)',
        WebkitBackdropFilter: 'blur(32px) saturate(190%)'
      }}
      className="fixed z-50 w-60 rounded-2xl bg-[#0b101b]/80 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.08)_inset] p-1.5 text-xs text-slate-200 select-none animate-in fade-in zoom-in-95 duration-150 font-sans"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Header Context Indicator */}
      <div className="px-2.5 py-1.5 mb-1 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          {entity?.type === 'WAREHOUSE' && <Building2 className="w-3.5 h-3.5 text-sky-400" />}
          {entity?.type === 'TRUCK' && <TruckIcon className="w-3.5 h-3.5 text-emerald-400" />}
          {entity?.type === 'SECURITY' && <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />}
          {entity?.type === 'SCALE' && <Scale className="w-3.5 h-3.5 text-amber-400" />}
          {(!entity || entity.type === 'GROUND') && <Compass className="w-3.5 h-3.5 text-slate-400" />}
          <span className="truncate max-w-[140px]">
            {entity?.name || (entity?.type === 'WAREHOUSE' ? targetWarehouse?.code : entity?.type === 'TRUCK' ? targetTruck?.plateNumber : 'Master Campus')}
          </span>
        </div>
        <span className="text-[10px] text-slate-500 font-mono">3D Twin</span>
      </div>

      {/* Target Entity Specific Actions */}
      {targetWarehouse && (
        <>
          <button
            onClick={() => {
              selectEntity({ type: 'WAREHOUSE', id: targetWarehouse.id });
              enterWarehouseInterior(targetWarehouse.id);
              onClose();
            }}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-sky-500/15 hover:text-sky-300 text-left transition-colors group"
          >
            <span className="flex items-center gap-2">
              <Eye className="w-3.5 h-3.5 text-sky-400" />
              <span>Inspect Interior Racks</span>
            </span>
            <ChevronRight className="w-3 h-3 opacity-40 group-hover:opacity-100" />
          </button>

          <button
            onClick={() => {
              selectEntity({ type: 'WAREHOUSE', id: targetWarehouse.id });
              setCameraTarget([targetWarehouse.position3D[0], 4, targetWarehouse.position3D[2]]);
              onClose();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-left transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Focus Camera on Hub</span>
          </button>
          <div className="my-1 border-t border-white/5" />
        </>
      )}

      {targetTruck && (
        <>
          <button
            onClick={() => {
              selectEntity({ type: 'TRUCK', id: targetTruck.id });
              setCameraPreset('CHASE');
              onClose();
            }}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-emerald-500/15 hover:text-emerald-300 text-left transition-colors group"
          >
            <span className="flex items-center gap-2">
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              <span>Chase View Cam</span>
            </span>
            <span className="text-[10px] text-emerald-400/80 font-mono">FOLLOW</span>
          </button>

          <button
            onClick={() => {
              selectEntity({ type: 'TRUCK', id: targetTruck.id });
              setCameraTarget([targetTruck.position3D[0], 2, targetTruck.position3D[2]]);
              onClose();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-left transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Focus Telemetry</span>
          </button>
          <div className="my-1 border-t border-white/5" />
        </>
      )}

      {/* Global Camera View Presets */}
      <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider font-semibold text-slate-500">
        Camera Viewpoints
      </div>

      <button
        onClick={() => {
          setCameraPreset('ORBIT');
          setCameraTarget([0, 0, 10]);
          onClose();
        }}
        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-left transition-colors"
      >
        <Compass className="w-3.5 h-3.5 text-slate-400" />
        <span>Isometric Perspective</span>
      </button>

      <button
        onClick={() => {
          setCameraPreset('TOP_DOWN');
          setCameraTarget([0, 0, 10]);
          onClose();
        }}
        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-left transition-colors"
      >
        <Layers className="w-3.5 h-3.5 text-slate-400" />
        <span>Satellite Overhead (2D Map)</span>
      </button>

      <div className="my-1 border-t border-white/5" />

      {/* Operations Quick Actions */}
      <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider font-semibold text-slate-500">
        Operations
      </div>

      <button
        onClick={() => {
          setDispatcherOpen(true);
          onClose();
        }}
        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-sky-500/15 hover:text-sky-300 text-left transition-colors"
      >
        <Send className="w-3.5 h-3.5 text-sky-400" />
        <span>Dispatch Freight Tractor...</span>
      </button>

      <button
        onClick={() => {
          toggleSimulation();
          onClose();
        }}
        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-left transition-colors"
      >
        <span className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Simulation Engine</span>
        </span>
        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${isSimulating ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
          {isSimulating ? 'LIVE' : 'PAUSED'}
        </span>
      </button>

      <button
        onClick={() => {
          resetCamera();
          onClose();
        }}
        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-left transition-colors text-slate-400"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Reset Terminal Orientation</span>
      </button>
    </div>
  );
};
