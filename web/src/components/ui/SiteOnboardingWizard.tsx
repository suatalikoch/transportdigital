'use client';

import React, { useState } from 'react';
import {
  Building2,
  Compass,
  Sliders,
  Check,
  X,
  ArrowRight,
  ShieldCheck,
  Scale,
  Layers
} from 'lucide-react';
import { useFleetStore } from '../../stores/useFleetStore';
import { SITE_LAYOUT_PRESETS, SiteLayoutPreset, WarehouseNodeConfig } from '../../types/siteLayout';

interface SiteOnboardingWizardProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SiteOnboardingWizard: React.FC<SiteOnboardingWizardProps> = ({
  isOpen,
  onClose
}) => {
  const switchSitePreset = useFleetStore((s) => s.switchSitePreset);
  const setCustomSiteLayout = useFleetStore((s) => s.setCustomSiteLayout);
  const setEditLayoutMode = useFleetStore((s) => s.setEditLayoutMode);
  const setCameraPreset = useFleetStore((s) => s.setCameraPreset);
  const setBlueprintImageUrl = useFleetStore((s) => s.setBlueprintImageUrl);
  const fetchRealWorldSurroundings = useFleetStore((s) => s.fetchRealWorldSurroundings);
  const isLoadingSurroundings = useFleetStore((s) => s.isLoadingSurroundings);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<'PATH' | 'CONFIGURE'>('PATH');
  const [siteName, setSiteName] = useState('Regional Logistics Hub');
  const [buildingCount, setBuildingCount] = useState(2);
  const [hasGateAndScale, setHasGateAndScale] = useState(true);
  const [hasSkybridges, setHasSkybridges] = useState(false);

  if (!isOpen) return null;

  const handleSelectArchetype = (presetId: string) => {
    switchSitePreset(presetId);
    onClose();
  };

  const handleLaunchBlueprint = () => {
    fileInputRef.current?.click();
  };

  const handleBlueprintFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setBlueprintImageUrl(url);
    setCameraPreset('TOP_DOWN');
    setEditLayoutMode(true);
    onClose();
  };

  const handleCreateGuidedSite = () => {
    const buildings: WarehouseNodeConfig[] = Array.from({ length: buildingCount }, (_, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = buildingCount === 1 ? 0 : col === 0 ? -32 : 32;
      const z = row * 36 - 10;
      return {
        id: `wh-guided-${i + 1}`,
        code: `WH-0${i + 1}`,
        name: `Facility ${i + 1}`,
        city: 'Primary Site',
        country: 'Enterprise',
        facilityType: i === 0 ? 'BULK_RECEIVING' : 'CROSS_DOCK_EXPRESS',
        position3D: [x, 0, z],
        dimensions: [34, 11, 28],
        color: '#007AFF',
        totalCapacityUnits: 80000,
        bayCount: 4,
        bayPlacement: buildingCount === 1 ? 'DUAL' : 'FRONT'
      };
    });

    const skybridgeConnections: [string, string][] = [];
    if (hasSkybridges && buildings.length >= 2) {
      for (let i = 0; i < buildings.length - 1; i++) {
        skybridgeConnections.push([buildings[i].id, buildings[i + 1].id]);
      }
    }

    const preset: SiteLayoutPreset = {
      id: `site-${Date.now().toString(36)}`,
      name: siteName.trim() || 'Enterprise Terminal',
      badge: `${buildingCount} ${buildingCount === 1 ? 'Facility' : 'Facilities'}`,
      description: 'Configured via Enterprise Site Setup.',
      groundDimensions: [145, 175],
      hasSkybridges,
      securityGatePosition: hasGateAndScale ? [-24, 0, 68] : [-24, 0, 68],
      wimScalePosition: hasGateAndScale ? [24, 0, 68] : [24, 0, 68],
      skybridgeConnections,
      buildings
    };

    setCustomSiteLayout(preset);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md animate-in fade-in duration-150">
      <div
        style={{
          backdropFilter: 'blur(36px) saturate(190%)',
          WebkitBackdropFilter: 'blur(36px) saturate(190%)'
        }}
        className="w-full max-w-2xl rounded-2xl bg-[#0b101b]/90 border border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.08)_inset] overflow-hidden text-slate-200 font-sans"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white tracking-tight">Site Configuration</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Choose an operational archetype, draft in 2D blueprint, or configure a custom site.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 'PATH' ? (
          <div className="p-6 space-y-5">
            {/* Industry Archetypes */}
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                Industry Archetypes
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {Object.values(SITE_LAYOUT_PRESETS).map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectArchetype(preset.id)}
                    className="p-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">{preset.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-sky-400 transition-colors" />
                    </div>
                    <div className="text-[11px] font-mono text-sky-400 mt-1">{preset.badge}</div>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {preset.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Authoring Paths */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.svg"
              className="hidden"
              onChange={handleBlueprintFileChange}
            />
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
              <button
                onClick={handleLaunchBlueprint}
                className="p-3.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/15 border border-sky-500/25 text-left transition-all"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                  <Compass className="w-4 h-4" />
                  <span>Import 2D Blueprint</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Upload a site floorplan image (.png, .jpg, .svg) and trace buildings in 2D top-down mode.
                </p>
              </button>

              <button
                onClick={() => setStep('CONFIGURE')}
                className="p-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-all"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Sliders className="w-4 h-4 text-slate-300" />
                  <span>Guided Site Setup</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Specify facility count, gatehouse & WIM scale, and inter-building skybridges.
                </p>
              </button>
            </div>

            {/* Real-World GIS Surroundings (OpenStreetMap) */}
            <div className="pt-2 border-t border-white/10">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Real-World Surroundings (OpenStreetMap)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { name: 'Frankfurt Cargo', lat: 50.0379, lon: 8.5622 },
                  { name: 'Rotterdam Port', lat: 51.8850, lon: 4.2867 },
                  { name: 'Chicago O\'Hare', lat: 41.9742, lon: -87.9073 }
                ].map((loc) => (
                  <button
                    key={loc.name}
                    disabled={isLoadingSurroundings}
                    onClick={async () => {
                      await fetchRealWorldSurroundings(loc.lat, loc.lon);
                      onClose();
                    }}
                    className="px-3 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-slate-200 transition-colors disabled:opacity-50"
                  >
                    {isLoadingSurroundings ? 'Loading...' : loc.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-4">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">
                Site Name
              </label>
              <input
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-black/30 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">
                Number of Warehouses
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    onClick={() => setBuildingCount(n)}
                    className={`flex-1 h-9 rounded-lg text-xs font-medium border transition-all flex items-center justify-center gap-1.5 ${
                      buildingCount === n
                        ? 'bg-sky-500 text-white border-sky-400 font-semibold'
                        : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{n} {n === 1 ? 'Hub' : 'Hubs'}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                onClick={() => setHasGateAndScale(!hasGateAndScale)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  hasGateAndScale
                    ? 'bg-sky-500/15 border-sky-500/35 text-white'
                    : 'bg-white/5 border-white/10 text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 text-sky-400" />
                  <span>Gatehouse & WIM Scale</span>
                </div>
                <div className="text-[11px] opacity-75 mt-1">ANPR entry & axle weighbridge</div>
              </button>

              <button
                onClick={() => setHasSkybridges(!hasSkybridges)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  hasSkybridges
                    ? 'bg-sky-500/15 border-sky-500/35 text-white'
                    : 'bg-white/5 border-white/10 text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Layers className="w-4 h-4 text-sky-400" />
                  <span>AGV Skybridges</span>
                </div>
                <div className="text-[11px] opacity-75 mt-1">Overhead inter-hub monorails</div>
              </button>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between">
              <button
                onClick={() => setStep('PATH')}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleCreateGuidedSite}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Generate Site</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
