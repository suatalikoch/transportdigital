'use client';

import React, { useState } from 'react';
import { useFleetStore } from '../../stores/useFleetStore';
import { CargoOperationType, TrailerLoadMode } from '../../types/transport';
import { CITY_INBOUND_ORIGIN_ID } from '../../types/navigation';
import { COMPANY_DIRECTORY } from '../../types/packageFactory';
import { AppleGlassSelect } from './AppleGlassSelect';
import { 
  Send, 
  X, 
  Truck as TruckIcon, 
  Building2, 
  User, 
  Boxes, 
  Palette, 
  Compass,
  ArrowRight
} from 'lucide-react';

const TRUCK_MODELS = [
  'Volvo FH16 750 Globetrotter',
  'Scania R500 V8 Streamline',
  'Mercedes-Benz Actros 1851 Gigaspace',
  'Peterbilt 579 UltraLoft Sleeper',
  'Kenworth T680 Next Gen Cummins X15',
  'MAN TGX 18.640 Individual Lion'
];

const VEHICLE_COLORS = [
  { name: 'Electric Sky Blue', hex: '#007AFF' },
  { name: 'Emerald Transit', hex: '#34C759' },
  { name: 'Hyper Tangerine', hex: '#FF9500' },
  { name: 'Royal Amethyst', hex: '#AF52DE' },
  { name: 'Apex Crimson', hex: '#FF2D55' }
];

export const FreightDispatcherModal: React.FC = () => {
  const isDispatcherOpen = useFleetStore((s) => s.isDispatcherOpen);
  const setDispatcherOpen = useFleetStore((s) => s.setDispatcherOpen);
  const warehouses = useFleetStore((s) => s.warehouses);
  const dispatchCustomTruck = useFleetStore((s) => s.dispatchCustomTruck);

  const [originId, setOriginId] = useState(CITY_INBOUND_ORIGIN_ID);
  const [destId, setDestId] = useState(warehouses[0]?.id || '');
  const [opType, setOpType] = useState<CargoOperationType>('INBOUND_REPLENISHMENT');
  const [trailerLoadMode, setTrailerLoadMode] = useState<TrailerLoadMode>('FULL_UNLOAD_THEN_RELOAD');
  const [fromCompany, setFromCompany] = useState(COMPANY_DIRECTORY[0]);
  const [toCompany, setToCompany] = useState(COMPANY_DIRECTORY[1]);
  const [carrierCompany, setCarrierCompany] = useState('Maersk European Logistics');
  const [packageCount, setPackageCount] = useState(6);
  const [driverName, setDriverName] = useState('Alexander Vance');
  const [cargoDesc, setCargoDesc] = useState('Enterprise Server Racks & Semiconductors');
  const [palletUnits, setPalletUnits] = useState(2400);
  const [model, setModel] = useState(TRUCK_MODELS[0]);
  const [color, setColor] = useState(VEHICLE_COLORS[0].hex);

  if (!isDispatcherOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isOutside = originId === CITY_INBOUND_ORIGIN_ID;
    dispatchCustomTruck({
      originWarehouseId: originId || CITY_INBOUND_ORIGIN_ID,
      destinationWarehouseId: destId || warehouses[0].id,
      operationType: trailerLoadMode === 'EMPTY_FOR_LOADING' ? 'OUTBOUND_FULFILLMENT' : opType,
      driverName,
      cargoDescription: cargoDesc,
      palletUnitsCount: Number(palletUnits) || 2000,
      model,
      color,
      fromOutsideGate: isOutside,
      carrierCompany,
      fromCompany,
      toCompany,
      trailerLoadMode,
      packageCount: Number(packageCount) || 6
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md pointer-events-auto">
      <div className="glass-panel-elevated w-full max-w-xl p-6 relative border border-white/20 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-current/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-400">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Dispatch Live Freight Transport</h2>
              <p className="text-xs opacity-75">Deploy vehicle into 3D twin highway bypass network</p>
            </div>
          </div>
          <button
            onClick={() => setDispatcherOpen(false)}
            className="p-1 rounded-md opacity-60 hover:opacity-100 hover:bg-current/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Trailer Arrival Mode */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider opacity-75 block mb-1.5">
              Trailer Arrival & Dock Operation Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setTrailerLoadMode('EMPTY_FOR_LOADING');
                  setOpType('OUTBOUND_FULFILLMENT');
                }}
                className={`p-2.5 rounded-lg border text-left transition-all ${
                  trailerLoadMode === 'EMPTY_FOR_LOADING'
                    ? 'border-purple-500 bg-purple-500/15 text-purple-300'
                    : 'border-current/10 opacity-70 hover:opacity-100'
                }`}
              >
                <div className="text-[11px] font-bold">Empty &rarr; Load</div>
                <div className="text-[10px] opacity-75 mt-0.5">Arrives empty, loads from racks, departs</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTrailerLoadMode('FULL_FOR_UNLOADING');
                  setOpType('INBOUND_REPLENISHMENT');
                }}
                className={`p-2.5 rounded-lg border text-left transition-all ${
                  trailerLoadMode === 'FULL_FOR_UNLOADING'
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-current/10 opacity-70 hover:opacity-100'
                }`}
              >
                <div className="text-[11px] font-bold">Full &rarr; Unload</div>
                <div className="text-[10px] opacity-75 mt-0.5">Unloads to racks one-by-one</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTrailerLoadMode('FULL_UNLOAD_THEN_RELOAD');
                  setOpType('INBOUND_REPLENISHMENT');
                }}
                className={`p-2.5 rounded-lg border text-left transition-all ${
                  trailerLoadMode === 'FULL_UNLOAD_THEN_RELOAD'
                    ? 'border-sky-500 bg-sky-500/15 text-sky-300'
                    : 'border-current/10 opacity-70 hover:opacity-100'
                }`}
              >
                <div className="text-[11px] font-bold">Full &rarr; Unload &amp; Load</div>
                <div className="text-[10px] opacity-75 mt-0.5">Unloads to racks, reloads outbound, departs</div>
              </button>
            </div>
          </div>

          {/* Route Origin & Destination */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider opacity-75 flex items-center gap-1 mb-1.5">
                <Building2 className="w-3.5 h-3.5 text-sky-400" /> Entry / Origin
              </label>
              <AppleGlassSelect
                items={[
                  {
                    id: CITY_INBOUND_ORIGIN_ID,
                    label: 'Outside Highway -> Security Gate',
                    subtitle: 'ANPR & Tonnage Check-In'
                  },
                  ...warehouses.map((w) => ({
                    id: w.id,
                    label: `${w.code} - ${w.name}`,
                    subtitle: `${w.city}, ${w.country}`
                  }))
                ]}
                selectedId={originId || CITY_INBOUND_ORIGIN_ID}
                onSelect={(id) => setOriginId(id)}
                className="w-full"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider opacity-75 flex items-center gap-1 mb-1.5">
                <Compass className="w-3.5 h-3.5 text-emerald-400" /> Target Warehouse
              </label>
              <AppleGlassSelect
                items={warehouses.map((w) => ({
                  id: w.id,
                  label: `${w.code} - ${w.name}`,
                  subtitle: `${w.city}, ${w.country}`
                }))}
                selectedId={destId || warehouses[0]?.id}
                onSelect={(id) => setDestId(id)}
                className="w-full"
              />
            </div>
          </div>

          {/* From Company -> To Company & Carrier */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider opacity-75 block mb-1">
                From Company
              </label>
              <input
                type="text"
                value={fromCompany}
                onChange={(e) => setFromCompany(e.target.value)}
                required
                className="w-full glass-card-item p-2 text-xs outline-none rounded-md bg-transparent border border-current/10"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider opacity-75 block mb-1">
                To Company
              </label>
              <input
                type="text"
                value={toCompany}
                onChange={(e) => setToCompany(e.target.value)}
                required
                className="w-full glass-card-item p-2 text-xs outline-none rounded-md bg-transparent border border-current/10"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider opacity-75 block mb-1">
                Packages (3-12)
              </label>
              <input
                type="number"
                min="3"
                max="12"
                value={packageCount}
                onChange={(e) => setPackageCount(Number(e.target.value))}
                required
                className="w-full glass-card-item p-2 text-xs outline-none rounded-md bg-transparent border border-current/10 font-mono font-bold"
              />
            </div>
          </div>

          {/* Cargo Manifest & Pallet Units */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider opacity-75 flex items-center gap-1 mb-1">
                <Boxes className="w-3.5 h-3.5 text-amber-400" /> Cargo Manifest Description
              </label>
              <input
                type="text"
                value={cargoDesc}
                onChange={(e) => setCargoDesc(e.target.value)}
                required
                className="w-full glass-card-item p-2.5 text-xs outline-none rounded-md bg-transparent border border-current/10 font-sans"
                placeholder="e.g. Cold-Chain Biologics"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider opacity-75 block mb-1">
                Pallet Count
              </label>
              <input
                type="number"
                min="500"
                max="5000"
                step="100"
                value={palletUnits}
                onChange={(e) => setPalletUnits(Number(e.target.value))}
                required
                className="w-full glass-card-item p-2.5 text-xs outline-none rounded-md bg-transparent border border-current/10 font-mono font-bold"
              />
            </div>
          </div>

          {/* Driver & Truck Model */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider opacity-75 flex items-center gap-1 mb-1">
                <User className="w-3.5 h-3.5 text-sky-400" /> Assigned Commercial Driver
              </label>
              <input
                type="text"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                required
                className="w-full glass-card-item p-2.5 text-xs outline-none rounded-md bg-transparent border border-current/10 font-sans"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider opacity-75 flex items-center gap-1 mb-1.5">
                <TruckIcon className="w-3.5 h-3.5 text-sky-400" /> Tractor Model
              </label>
              <AppleGlassSelect
                items={TRUCK_MODELS.map((m) => ({
                  id: m,
                  label: m
                }))}
                selectedId={model}
                onSelect={(id) => setModel(id)}
                className="w-full"
              />
            </div>
          </div>

          {/* Color Scheme Picker */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider opacity-75 flex items-center gap-1 mb-1.5">
              <Palette className="w-3.5 h-3.5 text-pink-400" /> Vehicle Livery Coating
            </label>
            <div className="flex items-center gap-3">
              {VEHICLE_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  title={c.name}
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    color === c.hex ? 'scale-110 border-white' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
              <span className="text-xs opacity-60 ml-2 font-medium">
                {VEHICLE_COLORS.find((c) => c.hex === color)?.name}
              </span>
            </div>
          </div>

          {/* Actions Footer */}
          <div className="pt-4 border-t border-current/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setDispatcherOpen(false)}
              className="glass-button px-4 py-2 text-xs font-semibold opacity-80 hover:opacity-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold rounded-md bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/25 hover:brightness-110 active:scale-95 transition-all flex items-center gap-1.5"
            >
              <span>Launch Transport</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
