'use client';

import React from 'react';
import { useFleetStore } from '../../stores/useFleetStore';
import { EnterpriseRegionId } from '../../types/transport';
import { SITE_LAYOUT_PRESETS } from '../../types/siteLayout';
import { AppleGlassSelect } from './AppleGlassSelect';
import { 
  Box, 
  Truck as TruckIcon, 
  Building2, 
  Users, 
  Activity, 
  Search, 
  Layers, 
  Sun,
  Moon,
  Globe2,
  Send,
  LayoutGrid,
  RotateCcw
} from 'lucide-react';

export const TopNavigation: React.FC = () => {
  const activeTab = useFleetStore((s) => s.activeTab);
  const setActiveTab = useFleetStore((s) => s.setActiveTab);
  const currentRegion = useFleetStore((s) => s.currentRegion);
  const switchRegion = useFleetStore((s) => s.switchRegion);
  const regions = useFleetStore((s) => s.regions);
  const warehouses = useFleetStore((s) => s.warehouses);
  const trucks = useFleetStore((s) => s.trucks);
  const theme = useFleetStore((s) => s.theme);
  const toggleTheme = useFleetStore((s) => s.toggleTheme);
  const focusOnWarehouse = useFleetStore((s) => s.focusOnWarehouse);
  const focusOnTruck = useFleetStore((s) => s.focusOnTruck);
  const isSimulating = useFleetStore((s) => s.isSimulating);
  const toggleSimulation = useFleetStore((s) => s.toggleSimulation);
  const resetSimulation = useFleetStore((s) => s.resetSimulation);
  const cameraPreset = useFleetStore((s) => s.cameraPreset);
  const setCameraPreset = useFleetStore((s) => s.setCameraPreset);
  const activeSitePreset = useFleetStore((s) => s.activeSitePreset);
  const switchSitePreset = useFleetStore((s) => s.switchSitePreset);
  const isEditLayoutMode = useFleetStore((s) => s.isEditLayoutMode);
  const setEditLayoutMode = useFleetStore((s) => s.setEditLayoutMode);
  const setSiteBuilderOpen = useFleetStore((s) => s.setSiteBuilderOpen);
  const setDispatcherOpen = useFleetStore((s) => s.setDispatcherOpen);
  const packageCount = useFleetStore((s) => s.packages.length);
  const isPackageTrackerOpen = useFleetStore((s) => s.isPackageTrackerOpen);
  const setPackageTrackerOpen = useFleetStore((s) => s.setPackageTrackerOpen);

  const isLight = theme === 'light';

  return (
    <header className="absolute top-4 left-4 right-4 z-30 pointer-events-none flex items-center justify-between">
      {/* LEFT: Unified Brand, Division & Site Layout Selector */}
      <div className="glass-panel h-11 px-3 flex items-center gap-3 pointer-events-auto">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-sky-400 flex items-center justify-center shadow-md">
          <Box className="w-4 h-4 text-white" />
        </div>

        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tracking-tight leading-none">TRANSPORT DIGITAL</span>
            <button
              onClick={toggleSimulation}
              title={isSimulating ? "Click to Pause Stream Simulation" : "Click to Resume Stream Simulation"}
              className="px-1.5 py-0.5 rounded-full text-[9px] font-medium tracking-wide flex items-center gap-1 bg-white/5 hover:bg-white/10 transition-colors"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isSimulating ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <span className={isSimulating ? 'text-emerald-400' : 'text-amber-400'}>
                {isSimulating ? 'LIVE' : 'PAUSED'}
              </span>
            </button>
            <button
              onClick={resetSimulation}
              title="Restart Simulation from Start"
              className="p-1 rounded-full bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="w-px h-5 bg-white/10" />

        {/* Global Multi-Site Selector */}
        <AppleGlassSelect
          items={regions.map((reg) => ({
            id: reg.id,
            label: `${reg.flag} ${reg.name}`,
            subtitle: reg.headquartersCity
          }))}
          selectedId={currentRegion}
          onSelect={(id) => switchRegion(id as EnterpriseRegionId)}
          prefixIcon={<Globe2 className="w-3.5 h-3.5 text-sky-400" />}
        />

        <div className="w-px h-5 bg-white/10" />

        {/* Dynamic Campus Layout Configuration Switcher */}
        <AppleGlassSelect
          items={[
            ...Object.values(SITE_LAYOUT_PRESETS).map((p) => ({
              id: p.id,
              label: p.name,
              subtitle: p.badge
            })),
            {
              id: 'SITE_SETUP_WIZARD_ACTION',
              label: 'New Site Configuration...',
              subtitle: 'Archetypes & Guided Setup'
            },
            {
              id: 'EDIT_LAYOUT_GIZMO_ACTION',
              label: isEditLayoutMode ? 'Exit Layout Edit' : 'Edit Layout in 3D...',
              subtitle: 'Move & Resize Hubs'
            }
          ]}
          selectedId={activeSitePreset.id}
          onSelect={(id) => {
            if (id === 'SITE_SETUP_WIZARD_ACTION') {
              setSiteBuilderOpen(true);
            } else if (id === 'EDIT_LAYOUT_GIZMO_ACTION') {
              setEditLayoutMode(!isEditLayoutMode);
            } else {
              switchSitePreset(id);
            }
          }}
          prefixIcon={<LayoutGrid className="w-3.5 h-3.5 text-amber-400" />}
          placeholder="Campus Layout..."
        />
      </div>

      {/* CENTER: Apple macOS Segmented Control Navigation */}
      <nav className="glass-panel h-11 px-1.5 flex items-center gap-1 pointer-events-auto">
        <button
          onClick={() => setActiveTab('3d-twin')}
          className={`h-8 px-3 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
            activeTab === '3d-twin'
              ? 'bg-sky-500 text-white shadow-sm font-semibold'
              : 'opacity-70 hover:opacity-100 hover:bg-white/5'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Digital Twin</span>
        </button>

        <button
          onClick={() => setActiveTab('fleet-tracking')}
          className={`h-8 px-3 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
            activeTab === 'fleet-tracking'
              ? 'bg-sky-500 text-white shadow-sm font-semibold'
              : 'opacity-70 hover:opacity-100 hover:bg-white/5'
          }`}
        >
          <TruckIcon className="w-3.5 h-3.5" />
          <span>Fleet</span>
        </button>

        <button
          onClick={() => setActiveTab('warehouses')}
          className={`h-8 px-3 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
            activeTab === 'warehouses'
              ? 'bg-sky-500 text-white shadow-sm font-semibold'
              : 'opacity-70 hover:opacity-100 hover:bg-white/5'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Hubs</span>
        </button>

        <button
          onClick={() => setActiveTab('drivers')}
          className={`h-8 px-3 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
            activeTab === 'drivers'
              ? 'bg-sky-500 text-white shadow-sm font-semibold'
              : 'opacity-70 hover:opacity-100 hover:bg-white/5'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Drivers</span>
        </button>

        <button
          onClick={() => setActiveTab('telematics')}
          className={`h-8 px-3 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
            activeTab === 'telematics'
              ? 'bg-sky-500 text-white shadow-sm font-semibold'
              : 'opacity-70 hover:opacity-100 hover:bg-white/5'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Stream</span>
        </button>
      </nav>

      {/* RIGHT: Unified Action Toolbar (Consistent 32px Button Height) */}
      <div className="glass-panel h-11 px-2 flex items-center gap-2 pointer-events-auto">
        {/* Camera Segmented Pill */}
        <div className="flex items-center p-0.5 rounded-md bg-black/20 text-xs">
          <button
            onClick={() => setCameraPreset('ORBIT')}
            className={`px-2 py-1 rounded text-[11px] font-medium transition-all ${
              cameraPreset === 'ORBIT' ? 'bg-sky-500 text-white font-semibold' : 'opacity-60 hover:opacity-100'
            }`}
          >
            Orbit
          </button>
          <button
            onClick={() => setCameraPreset('TOP_DOWN')}
            className={`px-2 py-1 rounded text-[11px] font-medium transition-all ${
              cameraPreset === 'TOP_DOWN' ? 'bg-sky-500 text-white font-semibold' : 'opacity-60 hover:opacity-100'
            }`}
          >
            Satellite
          </button>
          <button
            onClick={() => setCameraPreset('CHASE')}
            className={`px-2 py-1 rounded text-[11px] font-medium transition-all ${
              cameraPreset === 'CHASE' ? 'bg-sky-500 text-white font-semibold' : 'opacity-60 hover:opacity-100'
            }`}
          >
            Chase
          </button>
        </div>

        {/* Package Tracker Button */}
        <button
          onClick={() => setPackageTrackerOpen(!isPackageTrackerOpen)}
          className={`h-7 px-2.5 rounded-md border transition-all flex items-center gap-1.5 text-xs font-medium ${
            isPackageTrackerOpen
              ? 'bg-emerald-500/25 border-emerald-500/50 text-emerald-300'
              : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25'
          }`}
        >
          <Box className="w-3.5 h-3.5" />
          <span>Packages</span>
          <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-[10px] font-mono font-bold">
            {packageCount}
          </span>
        </button>

        {/* Dispatch Freight Button */}
        <button
          onClick={() => setDispatcherOpen(true)}
          className="h-7 px-2.5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-400 hover:bg-sky-500/25 active:scale-95 transition-all flex items-center gap-1.5 text-xs font-medium"
        >
          <Send className="w-3.5 h-3.5 text-sky-400" />
          <span>Dispatch</span>
        </button>

        {/* Quick Teleport Search */}
        <AppleGlassSelect
          items={[
            ...warehouses.map((w) => ({
              id: `wh:${w.id}`,
              label: `${w.code} • ${w.name}`,
              subtitle: `${w.city}, ${w.country}`,
              group: 'Facilities & Logistics Hubs'
            })),
            ...trucks.map((t) => ({
              id: `trk:${t.id}`,
              label: `${t.plateNumber} (${t.model})`,
              subtitle: `${t.status} • Driver: ${t.driver.name}`,
              group: 'Fleet Transport Units'
            }))
          ]}
          selectedId=""
          placeholder="Teleport to..."
          prefixIcon={<Search className="w-3 h-3 opacity-60 text-sky-400" />}
          align="right"
          onSelect={(val) => {
            if (val.startsWith('wh:')) focusOnWarehouse(val.replace('wh:', ''));
            if (val.startsWith('trk:')) focusOnTruck(val.replace('trk:', ''));
          }}
        />

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          title={isLight ? 'Switch to Midnight Dark Theme' : 'Switch to Cupertino Light Theme'}
          className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/10 flex items-center justify-center transition-all"
        >
          {isLight ? <Moon className="w-3.5 h-3.5 text-neutral-700" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
        </button>
      </div>
    </header>
  );
};
