import { create } from 'zustand';
import {
  Warehouse,
  Truck,
  SelectedEntity,
  EnterpriseRegion,
  EnterpriseRegionId,
  CargoOperationType,
  TrackablePackage,
  GateLogEntry,
  TrailerLoadMode
} from '../types/transport';
import { getRouteWaypoints, getDockingBayWorldPosition, getWarehouseWaitingStagingPosition, CITY_INBOUND_ORIGIN_ID, CITY_OUTBOUND_DEST_ID } from '../types/navigation';
import { SiteLayoutPreset, SITE_LAYOUT_PRESETS } from '../types/siteLayout';
import { buildWarehousesFromPreset, generateProceduralRoadNetwork } from '../types/proceduralCampus';
import { setTransientTruckTransform } from '../types/transientFleet';
import { stepVehicleKinematics } from '../lib/vehiclePhysics';
import {
  seedInitialPackages,
  generatePackagesForTruck,
  createTrackingEvent,
  formatSimTimestamp,
  getRackSlotWorldPosition,
  COMPANY_DIRECTORY
} from '../types/packageFactory';
import { ENTERPRISE_REGIONS, ALL_REGIONAL_WAREHOUSES, ALL_REGIONAL_TRUCKS } from '../data/fleetSeed';

export type EnterpriseRole = 'OPS_DIRECTOR' | 'YARD_MARSHALL';

export interface EnterpriseAlert {
  id: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  code: 'OVERWEIGHT_WIM' | 'TEMP_EXCURSION' | 'BAY_LOCKDOWN' | 'SLA_DWELL_BREACH';
  title: string;
  message: string;
  entityType: 'TRUCK' | 'WAREHOUSE';
  entityId: string;
  timestamp: string;
}

export type AppTheme = 'dark' | 'light';
export type CameraPreset = 'ORBIT' | 'TOP_DOWN' | 'CHASE' | 'INTERIOR';

interface FleetStoreState {
  currentRegion: EnterpriseRegionId;
  regions: EnterpriseRegion[];
  warehouses: Warehouse[];
  trucks: Truck[];
  packages: TrackablePackage[];
  gateLogs: GateLogEntry[];
  isPackageTrackerOpen: boolean;
  setPackageTrackerOpen: (open: boolean) => void;
  focusOnPackage: (packageId: string) => void;
  selectedEntity: SelectedEntity;
  activeTab: '3d-twin' | 'fleet-tracking' | 'warehouses' | 'drivers' | 'telematics';
  activeSitePreset: SiteLayoutPreset;
  switchSitePreset: (presetId: string) => void;
  loadSiteManifest: (siteId: string) => Promise<void>;
  isSiteBuilderOpen: boolean;
  setSiteBuilderOpen: (open: boolean) => void;
  setCustomSiteLayout: (customPreset: SiteLayoutPreset) => void;
  isEditLayoutMode: boolean;
  setEditLayoutMode: (edit: boolean) => void;
  blueprintImageUrl: string | null;
  setBlueprintImageUrl: (url: string | null) => void;
  surroundingsData: {
    center: { lat: number; lon: number };
    buildings: { id: number; points: [number, number][]; height: number }[];
    roads: { id: number; points: [number, number][]; highway: string }[];
  } | null;
  isLoadingSurroundings: boolean;
  fetchRealWorldSurroundings: (lat: number, lon: number) => Promise<void>;
  cameraTarget: [number, number, number];
  cameraPreset: CameraPreset;
  theme: AppTheme;
  userRole: EnterpriseRole;
  setUserRole: (role: EnterpriseRole) => void;
  alerts: EnterpriseAlert[];
  dismissAlert: (id: string) => void;
  focusAlertEntity: (alert: EnterpriseAlert) => void;
  isStreamConnected: boolean;
  connectTelemetryStream: () => void;
  disconnectTelemetryStream: () => void;
  interiorWarehouseId: string | null;
  roofExplosionProgress: number;
  selectedRackZone: string | null;
  isSimulating: boolean;
  isDispatcherOpen: boolean;
  setDispatcherOpen: (open: boolean) => void;
  dispatchCustomTruck: (params: {
    originWarehouseId: string;
    destinationWarehouseId: string;
    operationType: CargoOperationType;
    driverName: string;
    cargoDescription: string;
    palletUnitsCount: number;
    model: string;
    color: string;
    fromOutsideGate?: boolean;
    carrierCompany?: string;
    fromCompany?: string;
    toCompany?: string;
    trailerLoadMode?: TrailerLoadMode;
    packageCount?: number;
  }) => void;
  
  // Actions
  switchRegion: (regionId: EnterpriseRegionId) => void;
  selectEntity: (entity: SelectedEntity) => void;
  setActiveTab: (tab: '3d-twin' | 'fleet-tracking' | 'warehouses' | 'drivers' | 'telematics') => void;
  setCameraTarget: (target: [number, number, number]) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  focusOnWarehouse: (warehouseId: string) => void;
  enterWarehouseInterior: (warehouseId: string) => void;
  exitWarehouseInterior: () => void;
  selectRackZone: (zone: string | null) => void;
  focusOnTruck: (truckId: string) => void;
  resetCamera: () => void;
  toggleTheme: () => void;
  setTheme: (theme: AppTheme) => void;
  toggleDockingBayMaintenance: (warehouseId: string, bayId: string) => void;
  expediteDockingBayDeparture: (warehouseId: string, bayId: string) => void;
  toggleSimulation: () => void;
  resetSimulation: () => void;
  tickSimulation: (delta: number) => void;
}

let activeEventSource: EventSource | null = null;

function repositionTrucksForLayout(trucks: Truck[], warehouses: Warehouse[]): Truck[] {
  return trucks.map((t, idx) => {
    const assignedWh = warehouses[idx % warehouses.length];
    const nextWh = warehouses[(idx + 1) % warehouses.length];
    return {
      ...t,
      currentWarehouseId: assignedWh.id,
      destinationWarehouseId: nextWh.id,
      position3D: [assignedWh.position3D[0], 0, assignedWh.position3D[2] + assignedWh.dimensions[2] / 2 + 10] as [number, number, number],
      currentWaypointIndex: 0,
      assignedBayId: undefined,
      status: 'IN_TRANSIT' as const
    };
  });
}

export const useFleetStore = create<FleetStoreState>((set, get) => ({
  currentRegion: 'EUROPE_CENTRAL',
  regions: ENTERPRISE_REGIONS,
  warehouses: ALL_REGIONAL_WAREHOUSES['EUROPE_CENTRAL'],
  trucks: ALL_REGIONAL_TRUCKS['EUROPE_CENTRAL'],
  packages: seedInitialPackages(ALL_REGIONAL_TRUCKS['EUROPE_CENTRAL'], ALL_REGIONAL_WAREHOUSES['EUROPE_CENTRAL']),
  gateLogs: [],
  isPackageTrackerOpen: false,
  setPackageTrackerOpen: (open) => set({ isPackageTrackerOpen: open }),
  selectedEntity: null,
  activeTab: '3d-twin',
  activeSitePreset: SITE_LAYOUT_PRESETS.MASTER_CAMPUS,
  isSiteBuilderOpen: false,
  setSiteBuilderOpen: (open) => set({ isSiteBuilderOpen: open }),
  isEditLayoutMode: false,
  setEditLayoutMode: (edit) => set({ isEditLayoutMode: edit }),
  blueprintImageUrl: null,
  setBlueprintImageUrl: (url) => set({ blueprintImageUrl: url }),
  surroundingsData: null,
  isLoadingSurroundings: false,
  fetchRealWorldSurroundings: async (lat, lon) => {
    set({ isLoadingSurroundings: true });
    try {
      const res = await fetch(`/api/gis/surroundings?lat=${lat}&lon=${lon}&radius=400`);
      if (res.ok) {
        const data = await res.json();
        set({ surroundingsData: data, isLoadingSurroundings: false });
        return;
      }
    } catch {
      // Ignore network errors
    }
    set({ isLoadingSurroundings: false });
  },
  setCustomSiteLayout: (customPreset) => {
    const newWarehouses = buildWarehousesFromPreset(customPreset, get().currentRegion);
    const updatedTrucks = repositionTrucksForLayout(get().trucks, newWarehouses);
    set({
      activeSitePreset: customPreset,
      warehouses: newWarehouses,
      trucks: updatedTrucks,
      selectedEntity: { type: 'WAREHOUSE', id: newWarehouses[0].id },
      cameraTarget: [newWarehouses[0].position3D[0], 4, newWarehouses[0].position3D[2]]
    });
  },
  switchSitePreset: (presetId) => {
    void get().loadSiteManifest(presetId);
  },
  loadSiteManifest: async (siteId) => {
    const preset: SiteLayoutPreset = SITE_LAYOUT_PRESETS[siteId] || SITE_LAYOUT_PRESETS.MASTER_CAMPUS;
    get().setCustomSiteLayout(preset);
  },
  cameraTarget: [-46, 4, -22],
  cameraPreset: 'ORBIT',
  theme: 'dark',
  userRole: 'OPS_DIRECTOR',
  setUserRole: (role) => set({ userRole: role }),
  alerts: [
    {
      id: 'alert-wim-01',
      severity: 'WARNING',
      code: 'OVERWEIGHT_WIM',
      title: 'WIM Axle Load Threshold',
      message: 'FRA-9921-EU gross cargo 23,800 kg approaching 24,000 kg limit.',
      entityType: 'TRUCK',
      entityId: 'truck-eur-105-city',
      timestamp: 'Just now'
    },
    {
      id: 'alert-cold-02',
      severity: 'INFO',
      code: 'TEMP_EXCURSION',
      title: 'Cold-Chain Telemetry Nominal',
      message: 'K-9901-XX biopharma cargo holding steady at +3.8°C.',
      entityType: 'TRUCK',
      entityId: 'truck-eur-102',
      timestamp: '2m ago'
    }
  ],
  dismissAlert: (id) => set((state) => ({ alerts: state.alerts.filter((a) => a.id !== id) })),
  focusAlertEntity: (alert) => {
    if (alert.entityType === 'TRUCK') {
      get().focusOnTruck(alert.entityId);
    } else {
      get().focusOnWarehouse(alert.entityId);
    }
  },
  isStreamConnected: false,
  connectTelemetryStream: () => {
    if (typeof window === 'undefined' || activeEventSource) return;
    const es = new EventSource('/api/telemetry/stream');
    activeEventSource = es;

    es.addEventListener('STREAM_CONNECTED', () => {
      set({ isStreamConnected: true });
    });

    es.addEventListener('COLD_CHAIN_PING', (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        set((state) => ({
          trucks: state.trucks.map((t) =>
            t.id === data.truckId
              ? { ...t, telemetry: { ...t.telemetry, cargoTempCelsius: data.cargoTempC } }
              : t
          )
        }));
      } catch {
        // Ignore malformed SSE payload
      }
    });

    es.onerror = () => {
      set({ isStreamConnected: false });
    };
  },
  disconnectTelemetryStream: () => {
    if (activeEventSource) {
      activeEventSource.close();
      activeEventSource = null;
      set({ isStreamConnected: false });
    }
  },
  interiorWarehouseId: null,
  roofExplosionProgress: 0,
  selectedRackZone: null,
  isSimulating: true,
  isDispatcherOpen: false,
  setDispatcherOpen: (open) => set({ isDispatcherOpen: open }),

  dispatchCustomTruck: (params) => {
    const warehouses = get().warehouses;
    const originWh = warehouses.find((w) => w.id === params.originWarehouseId) || warehouses[0];
    const destWh = warehouses.find((w) => w.id === params.destinationWarehouseId) || warehouses[1] || warehouses[0];
    const regionId = get().currentRegion;
    const fromOutside = params.fromOutsideGate ?? (params.originWarehouseId === CITY_INBOUND_ORIGIN_ID);
    const loadMode: TrailerLoadMode =
      params.trailerLoadMode ??
      (params.operationType === 'INBOUND_REPLENISHMENT' ? 'FULL_UNLOAD_THEN_RELOAD' : 'EMPTY_FOR_LOADING');

    const truckId = `truck-dispatch-${Date.now().toString(36)}`;
    const randomPlateNum = `${(fromOutside ? 'EU' : originWh.country.slice(0, 2)).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}-TD`;
    const shipmentId = `SHP-2026-${Math.floor(100 + Math.random() * 899)}`;

    // Start either outside North Security Gate ([-34, 0, 136]) or at origin apron
    const startPos: [number, number, number] = fromOutside
      ? [-34, 0, 136]
      : [originWh.position3D[0], 0, originWh.position3D[2] + originWh.dimensions[2] / 2 + 10];

    const isEmptyArrival = loadMode === 'EMPTY_FOR_LOADING';
    const pkgCount = Math.max(3, Math.min(12, params.packageCount ?? 6));
    const initialCargoWeight = isEmptyArrival ? 0 : Math.round(params.palletUnitsCount * 8.5);

    const newTruck: Truck = {
      id: truckId,
      plateNumber: randomPlateNum,
      model: params.model,
      carrierCompany: params.carrierCompany || 'EuroFreight Express GmbH',
      fromCompany: params.fromCompany || COMPANY_DIRECTORY[0],
      toCompany: params.toCompany || COMPANY_DIRECTORY[1],
      shipmentId,
      tareWeightKg: 6500,
      trailerLoadMode: loadMode,
      status: 'IN_TRANSIT',
      operationType: params.operationType,
      regionId,
      currentWarehouseId: fromOutside ? CITY_INBOUND_ORIGIN_ID : originWh.id,
      destinationWarehouseId: destWh.id,
      palletUnitsCount: params.palletUnitsCount,
      cargoWeightKg: initialCargoWeight,
      maxWeightKg: 28000,
      cargoDescription: params.cargoDescription,
      position3D: startPos,
      rotation3D: [0, fromOutside ? Math.PI : 0, 0],
      color: params.color,
      currentWaypointIndex: 0,
      driver: {
        id: `drv-${Date.now().toString(36).slice(-4)}`,
        name: params.driverName,
        licenseNumber: `EU-CDL-${Math.floor(100000 + Math.random() * 900000)}`,
        safetyRating: +(4.9 + Math.random() * 0.1).toFixed(2),
        hoursOnDuty: 0.5,
        contactNumber: '+1 800-DISPATCH'
      },
      telemetry: {
        speedKmh: 75,
        fuelPercent: 98,
        engineTempCelsius: 82,
        cargoTempCelsius: 18.5,
        latitude: 50.0,
        longitude: 10.0,
        headingDegrees: fromOutside ? 180 : 90,
        lastPingTimestamp: fromOutside
          ? `Outside Highway -> Approaching Security Gate (${destWh.code})`
          : `Direct Dispatch -> Route ${originWh.code} -> ${destWh.code}`
      }
    };

    const newPackages = generatePackagesForTruck(newTruck, warehouses, pkgCount);

    set((state) => ({
      trucks: [newTruck, ...state.trucks],
      packages: [...newPackages, ...state.packages],
      selectedEntity: { type: 'TRUCK', id: newTruck.id },
      cameraTarget: [newTruck.position3D[0], 2, newTruck.position3D[2]],
      isDispatcherOpen: false
    }));
  },

  switchRegion: (regionId) => {
    const newWarehouses = ALL_REGIONAL_WAREHOUSES[regionId] || ALL_REGIONAL_WAREHOUSES['EUROPE_CENTRAL'];
    const newTrucks = ALL_REGIONAL_TRUCKS[regionId] || ALL_REGIONAL_TRUCKS['EUROPE_CENTRAL'];
    const firstWh = newWarehouses[0];

    set({
      currentRegion: regionId,
      warehouses: newWarehouses,
      trucks: newTrucks,
      packages: seedInitialPackages(newTrucks, newWarehouses),
      gateLogs: [],
      selectedEntity: { type: 'WAREHOUSE', id: firstWh.id },
      interiorWarehouseId: null,
      selectedRackZone: null,
      cameraPreset: 'ORBIT',
      cameraTarget: [firstWh.position3D[0], firstWh.position3D[1] + 4, firstWh.position3D[2]]
    });

    const regionCoords: Record<EnterpriseRegionId, [number, number]> = {
      EUROPE_CENTRAL: [50.0242, 8.5565],
      NORTH_AMERICA: [41.9742, -87.9073],
      ASIA_PACIFIC: [35.7720, 140.3929]
    };
    const [lat, lon] = regionCoords[regionId] || regionCoords.EUROPE_CENTRAL;
    void get().fetchRealWorldSurroundings(lat, lon);
  },

  selectEntity: (entity) => set({ selectedEntity: entity }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setCameraTarget: (target) => set({ cameraTarget: target }),
  setCameraPreset: (preset) => set({ cameraPreset: preset }),
  selectRackZone: (zone) => set({ selectedRackZone: zone }),
  toggleSimulation: () => set((state) => ({ isSimulating: !state.isSimulating })),

  resetSimulation: () => {
    const regionId = get().currentRegion;
    const freshWarehouses = ALL_REGIONAL_WAREHOUSES[regionId] || ALL_REGIONAL_WAREHOUSES['EUROPE_CENTRAL'];
    const freshTrucks = ALL_REGIONAL_TRUCKS[regionId] || ALL_REGIONAL_TRUCKS['EUROPE_CENTRAL'];
    freshTrucks.forEach((t) => {
      setTransientTruckTransform(t.id, {
        x: t.position3D[0],
        y: t.position3D[1],
        z: t.position3D[2],
        rotY: t.rotation3D[1],
        speedKmh: t.telemetry.speedKmh
      });
    });
    set({
      warehouses: freshWarehouses,
      trucks: freshTrucks,
      packages: seedInitialPackages(freshTrucks, freshWarehouses),
      gateLogs: [],
      selectedEntity: null,
      interiorWarehouseId: null,
      selectedRackZone: null,
      isSimulating: true
    });
  },

  tickSimulation: (rawDelta) => {
    // Clamp delta to 50ms max so tab-switches or frame spikes never teleport trucks through walls
    const delta = Math.min(rawDelta, 0.05);
    // Smooth roof explosion transition
    const isInterior = !!get().interiorWarehouseId;
    set((state) => {
      const target = isInterior ? 1 : 0;
      const current = state.roofExplosionProgress;
      const diff = target - current;
      const speed = delta * 2.5;
      const nextProgress = Math.abs(diff) < speed ? target : current + Math.sign(diff) * speed;
      return { roofExplosionProgress: nextProgress };
    });

    if (!get().isSimulating) return;

    const currentRegion = get().currentRegion;

    // Simulation tick with Real-Life Docking Bay Assignment, One-by-One Package Transfer & Gate Telemetry
    set((state) => {
      const updatedWarehouses = state.warehouses.map((wh) => ({
        ...wh,
        dockingBays: wh.dockingBays.map((b) => ({ ...b }))
      }));
      let updatedPackages = state.packages.map((p) => ({ ...p }));
      const newGateLogs = [...state.gateLogs];

      const [gateX, , gateZ] = state.activeSitePreset.securityGatePosition || [-34, 0, 114];
      const [scaleX, , scaleZ] = state.activeSitePreset.wimScalePosition || [34, 0, 114];

      const updatedTrucks = state.trucks.map((truck) => {
        // 1. DOCKED TRUCKS (ONE-BY-ONE LOADING / UNLOADING AT THE BAY)
        if (truck.status === 'LOADING' || truck.status === 'UNLOADING') {
          const wh = updatedWarehouses.find((w) => w.id === truck.currentWarehouseId);
          const bay = wh?.dockingBays.find((b) => b.id === truck.assignedBayId);

          if (truck.status === 'UNLOADING') {
            // Find active or next inbound package on this truck
            let activePkg = updatedPackages.find(
              (p) => p.id === truck.activeTransferPackageId &&
                (p.status === 'UNLOADING_FROM_TRUCK' || p.status === 'MOVING_TO_RACK')
            );
            if (!activePkg) {
              activePkg = updatedPackages.find(
                (p) => p.truckId === truck.id &&
                  (p.status === 'ON_INBOUND_TRUCK' || p.status === 'AT_SECURITY_GATE')
              );
            }

            if (activePkg) {
              const nextProgress = Math.min(1, (truck.transferStepProgress ?? 0) + delta * 0.45);
              const nextStatus = nextProgress < 0.45 ? ('UNLOADING_FROM_TRUCK' as const) : ('MOVING_TO_RACK' as const);

              const pkgIdx = updatedPackages.findIndex((p) => p.id === activePkg!.id);
              if (nextProgress >= 1) {
                // Package arrived at warehouse rack!
                const actorLabel =
                  activePkg.handlingMethod === 'ELECTRIC_FORKLIFT'
                    ? 'Electric Forklift #1'
                    : activePkg.handlingMethod === 'MANUAL_PALLET_JACK'
                      ? 'Human + Manual Pallet Jack'
                      : 'Warehouse Associate';
                updatedPackages[pkgIdx] = {
                  ...activePkg,
                  status: 'STORED_IN_RACK',
                  warehouseId: wh?.id,
                  truckId: undefined,
                  transferProgress: 1,
                  history: [
                    ...activePkg.history,
                    createTrackingEvent(
                      'STORED_IN_RACK',
                      `${wh?.code || 'WH'} ${activePkg.rackZoneId || 'Zone-A1'} S${activePkg.shelfLevel || 1}`,
                      actorLabel,
                      `Unloaded from ${truck.plateNumber} at Bay #${bay?.bayNumber || 1} and placed in ${activePkg.rackZoneId}`
                    )
                  ]
                };

                if (wh) {
                  wh.currentOccupancyUnits = Math.min(wh.totalCapacityUnits, wh.currentOccupancyUnits + 120);
                  wh.inboundUnitsToday = (wh.inboundUnitsToday || 0) + 120;
                }

                return {
                  ...truck,
                  activeTransferPackageId: undefined,
                  transferStepProgress: 0,
                  cargoWeightKg: Math.max(0, truck.cargoWeightKg - activePkg.weightKg),
                  telemetry: {
                    ...truck.telemetry,
                    lastPingTimestamp: `Unloaded ${activePkg.id} -> ${activePkg.rackZoneId} (${wh?.code || 'WH'})`
                  }
                };
              } else {
                const isJustStarting = activePkg.status === 'ON_INBOUND_TRUCK' || activePkg.status === 'AT_SECURITY_GATE';
                updatedPackages[pkgIdx] = {
                  ...activePkg,
                  status: nextStatus,
                  warehouseId: wh?.id,
                  bayId: bay?.id,
                  transferProgress: nextProgress,
                  history: isJustStarting
                    ? [
                        ...activePkg.history,
                        createTrackingEvent(
                          'UNLOADING_FROM_TRUCK',
                          `${wh?.code || 'WH'} Bay #${bay?.bayNumber || 1}`,
                          activePkg.handlingMethod,
                          `Unloading one-by-one from ${truck.plateNumber} to ${activePkg.rackZoneId}`
                        )
                      ]
                    : activePkg.history
                };

                return {
                  ...truck,
                  activeTransferPackageId: activePkg.id,
                  transferStepProgress: nextProgress,
                  telemetry: {
                    ...truck.telemetry,
                    lastPingTimestamp: `Unloading ${activePkg.id} -> ${activePkg.rackZoneId} (${Math.round(nextProgress * 100)}%)`
                  }
                };
              }
            }

            // All inbound packages unloaded! Check if this truck should now LOAD outbound packages or depart
            if (truck.trailerLoadMode === 'FULL_UNLOAD_THEN_RELOAD' && wh) {
              // Assign stored packages in this warehouse (or generate outbound ones) to load onto this truck
              const availableRackPkgs = updatedPackages
                .filter((p) => p.warehouseId === wh.id && p.status === 'STORED_IN_RACK')
                .slice(0, 4);

              if (availableRackPkgs.length > 0) {
                const nextDestWh = state.warehouses.find((w) => w.id !== wh.id) || state.warehouses[0];
                availableRackPkgs.forEach((rp) => {
                  const idx = updatedPackages.findIndex((p) => p.id === rp.id);
                  if (idx >= 0) {
                    updatedPackages[idx] = {
                      ...rp,
                      truckId: truck.id,
                      destinationWarehouseId: nextDestWh.id,
                      bayId: bay?.id,
                      transferProgress: 0
                    };
                  }
                });

                return {
                  ...truck,
                  status: 'LOADING' as const,
                  bayOperationPhase: 'LOADING' as const,
                  operationType: 'OUTBOUND_FULFILLMENT' as const,
                  activeTransferPackageId: undefined,
                  transferStepProgress: 0,
                  telemetry: {
                    ...truck.telemetry,
                    lastPingTimestamp: `Unload Complete -> Loading ${availableRackPkgs.length} Outbound Packages`
                  }
                };
              }
            }
          }

          if (truck.status === 'LOADING') {
            let activePkg = updatedPackages.find(
              (p) => p.id === truck.activeTransferPackageId &&
                (p.status === 'PICKING_FROM_RACK' || p.status === 'LOADING_TO_TRUCK')
            );
            if (!activePkg) {
              activePkg = updatedPackages.find(
                (p) => p.truckId === truck.id && p.status === 'STORED_IN_RACK'
              );
            }

            if (activePkg) {
              const nextProgress = Math.min(1, (truck.transferStepProgress ?? 0) + delta * 0.45);
              const nextStatus = nextProgress < 0.55 ? ('PICKING_FROM_RACK' as const) : ('LOADING_TO_TRUCK' as const);
              const pkgIdx = updatedPackages.findIndex((p) => p.id === activePkg!.id);

              if (nextProgress >= 1) {
                const actorLabel =
                  activePkg.handlingMethod === 'ELECTRIC_FORKLIFT'
                    ? 'Electric Forklift #1'
                    : activePkg.handlingMethod === 'MANUAL_PALLET_JACK'
                      ? 'Human + Manual Pallet Jack'
                      : 'Warehouse Associate';
                updatedPackages[pkgIdx] = {
                  ...activePkg,
                  status: 'ON_OUTBOUND_TRUCK',
                  warehouseId: undefined,
                  transferProgress: 1,
                  history: [
                    ...activePkg.history,
                    createTrackingEvent(
                      'ON_OUTBOUND_TRUCK',
                      `Trailer ${truck.plateNumber}`,
                      actorLabel,
                      `Picked from ${activePkg.rackZoneId || 'Rack'} and loaded onto ${truck.plateNumber}`
                    )
                  ]
                };

                if (wh) {
                  wh.currentOccupancyUnits = Math.max(1000, wh.currentOccupancyUnits - 120);
                  wh.outboundUnitsToday = (wh.outboundUnitsToday || 0) + 120;
                }

                return {
                  ...truck,
                  activeTransferPackageId: undefined,
                  transferStepProgress: 0,
                  cargoWeightKg: truck.cargoWeightKg + activePkg.weightKg,
                  telemetry: {
                    ...truck.telemetry,
                    lastPingTimestamp: `Loaded ${activePkg.id} onto ${truck.plateNumber}`
                  }
                };
              } else {
                const isJustStarting = activePkg.status === 'STORED_IN_RACK';
                updatedPackages[pkgIdx] = {
                  ...activePkg,
                  status: nextStatus,
                  transferProgress: nextProgress,
                  history: isJustStarting
                    ? [
                        ...activePkg.history,
                        createTrackingEvent(
                          'PICKING_FROM_RACK',
                          `${wh?.code || 'WH'} ${activePkg.rackZoneId || 'Zone-A1'}`,
                          activePkg.handlingMethod,
                          `Picking ${activePkg.id} from rack to load ${truck.plateNumber}`
                        )
                      ]
                    : activePkg.history
                };

                return {
                  ...truck,
                  activeTransferPackageId: activePkg.id,
                  transferStepProgress: nextProgress,
                  telemetry: {
                    ...truck.telemetry,
                    lastPingTimestamp: `Loading ${activePkg.id} from ${activePkg.rackZoneId || 'Rack'} (${Math.round(nextProgress * 100)}%)`
                  }
                };
              }
            }
          }

          // All packages transferred -> Free bay & depart to destination!
          if (bay) {
            bay.isOccupied = false;
            bay.dockedTruckId = undefined;
          }

          const nextOp: CargoOperationType =
            truck.trailerLoadMode === 'FULL_FOR_UNLOADING' ? 'INBOUND_REPLENISHMENT' : 'OUTBOUND_FULFILLMENT';
          const sendToCityHighway = nextOp === 'OUTBOUND_FULFILLMENT' && Math.random() < 0.55;
          const nextDestId = sendToCityHighway
            ? CITY_OUTBOUND_DEST_ID
            : (state.warehouses.find((w) => w.id !== truck.currentWarehouseId)?.id || state.warehouses[0].id);

          return {
            ...truck,
            status: 'IN_TRANSIT' as const,
            operationType: nextOp,
            destinationWarehouseId: nextDestId,
            assignedBayId: undefined,
            queuePosition: undefined,
            activeTransferPackageId: undefined,
            transferStepProgress: 0,
            currentWaypointIndex: 0,
            telemetry: {
              ...truck.telemetry,
              speedKmh: 78,
              lastPingTimestamp: sendToCityHighway
                ? `Departed Bay -> Dispatched to City Highway (Via WIM Scale)`
                : `Departed Bay -> En Route to ${nextDestId}`
            }
          };
        }

        // 2. TRUCKS IN WAITING STAGING QUEUE
        if (truck.status === 'WAITING_FOR_BAY') {
          const destWh = updatedWarehouses.find((w) => w.id === truck.destinationWarehouseId);
          if (!destWh) return truck;

          const freeBay = destWh.dockingBays.find((b) => !b.isOccupied && !b.isMaintenanceLocked);
          if (freeBay) {
            freeBay.isOccupied = true;
            freeBay.dockedTruckId = truck.id;

            return {
              ...truck,
              status: 'IN_TRANSIT' as const,
              assignedBayId: freeBay.id,
              queuePosition: undefined,
              telemetry: {
                ...truck.telemetry,
                speedKmh: 18,
                lastPingTimestamp: `Bay #${freeBay.bayNumber} Cleared -> Moving to Bay`
              }
            };
          }

          return {
            ...truck,
            telemetry: {
              ...truck.telemetry,
              speedKmh: 0,
              lastPingTimestamp: `Staging Yard (Holding for available Bay)`
            }
          };
        }

        // 2.5 TRUCKS REVERSING INTO ASSIGNED DOCKING BAY (Articulated Tractor-Trailer Backing Physics)
        if (truck.status === 'REVERSING_TO_BAY') {
          const destId = truck.destinationWarehouseId || state.warehouses[1].id;
          const destWh = updatedWarehouses.find((w) => w.id === destId);
          if (!destWh || !truck.assignedBayId) return truck;

          const bay = destWh.dockingBays.find((b) => b.id === truck.assignedBayId);
          const bayNumber = bay ? bay.bayNumber : 1;
          const bayCoords = getDockingBayWorldPosition(destWh, bayNumber);
          const isCrossDock = destWh.facilityType === 'CROSS_DOCK_EXPRESS';
          const isBackBay = isCrossDock && bayNumber > 2;
          const parkedRotY = isBackBay ? Math.PI : 0;

          const dx = bayCoords[0] - truck.position3D[0];
          const dz = bayCoords[2] - truck.position3D[2];
          const dist = Math.hypot(dx, dz);

          const normalizeAngle = (a: number) => {
            let res = a;
            while (res < -Math.PI) res += Math.PI * 2;
            while (res > Math.PI) res -= Math.PI * 2;
            return res;
          };

          // Trailer heading aims rear of trailer toward bay, blending to parkedRotY as it nears dock
          const angleRearToBay = Math.atan2(-dx, -dz);
          const blend = Math.max(0, Math.min(1, (dist - 1.5) / 8.0));
          const desiredTrailerYaw = parkedRotY + normalizeAngle(angleRearToBay - parkedRotY) * blend;

          // Tractor head steers left/right to guide trailer, then counter-steers to straighten in front of trailer
          const trailerErr = normalizeAngle(desiredTrailerYaw - truck.rotation3D[1]);
          const jackknifeOffset = dist > 2.5 ? Math.max(-0.62, Math.min(0.62, -trailerErr * 1.65)) : 0;
          const targetCabYaw = parkedRotY + normalizeAngle(desiredTrailerYaw - parkedRotY) + jackknifeOffset;

          const currentAngle = truck.rotation3D[1];
          const angleDiff = normalizeAngle(targetCabYaw - currentAngle);
          const maxReverseTurn = 1.45 * delta;
          const smoothedAngle =
            Math.abs(angleDiff) <= maxReverseTurn
              ? targetCabYaw
              : currentAngle + Math.sign(angleDiff) * maxReverseTurn;

          const trailerRotY = parkedRotY + normalizeAngle(desiredTrailerYaw - parkedRotY);

          const reverseSpeed = ((11 * 1000) / 3600) * delta * 0.22; // 11 km/h reverse
          // Pause reversing only if another moving/non-docked truck is too close
          const blockedWhileReversing = state.trucks.some(
            (other) =>
              other.id !== truck.id &&
              other.status !== 'LOADING' &&
              other.status !== 'UNLOADING' &&
              other.assignedBayId !== truck.assignedBayId &&
              Math.hypot(other.position3D[0] - truck.position3D[0], other.position3D[2] - truck.position3D[2]) < 5.5
          );
          if (blockedWhileReversing) {
            return {
              ...truck,
              telemetry: {
                ...truck.telemetry,
                speedKmh: 0,
                lastPingTimestamp: `Holding Reverse -> Waiting for Apron Clearance`
              }
            };
          }

          if (dist > 0.5) {
            let newX = truck.position3D[0] + (dx / dist) * Math.min(reverseSpeed, dist);
            let newZ = truck.position3D[2] + (dz / dist) * Math.min(reverseSpeed, dist);

            // Prevent tractor from ever entering warehouse AABB while backing
            for (const w of updatedWarehouses) {
              const halfW = w.dimensions[0] / 2 + 1.2;
              const halfD = w.dimensions[2] / 2 + 1.2;
              const relX = newX - w.position3D[0];
              const relZ = newZ - w.position3D[2];
              if (Math.abs(relX) < halfW && Math.abs(relZ) < halfD) {
                const penX = halfW - Math.abs(relX);
                const penZ = halfD - Math.abs(relZ);
                if (penX < penZ) {
                  newX = w.position3D[0] + Math.sign(relX || 1) * halfW;
                } else {
                  newZ = w.position3D[2] + Math.sign(relZ || 1) * halfD;
                }
              }
            }

            setTransientTruckTransform(truck.id, {
              x: newX,
              y: 0,
              z: newZ,
              rotY: smoothedAngle,
              trailerRotY,
              speedKmh: 11
            });
            return {
              ...truck,
              position3D: [newX, 0, newZ] as [number, number, number],
              rotation3D: [0, smoothedAngle, 0] as [number, number, number],
              telemetry: {
                ...truck.telemetry,
                speedKmh: 11,
                lastPingTimestamp: `Backing into ${destWh.code} Bay #${bayNumber} (Articulated Reverse)`
              }
            };
          } else {
            const nextOrigin = destId;
            const nextDest = state.warehouses.find((w) => w.id !== destId) || state.warehouses[0];
            const nextStatus = truck.trailerLoadMode === 'EMPTY_FOR_LOADING' ? ('LOADING' as const) : ('UNLOADING' as const);

            if (nextStatus === 'LOADING') {
              const hasAssigned = updatedPackages.some((p) => p.truckId === truck.id && p.status === 'STORED_IN_RACK');
              if (!hasAssigned) {
                const avail = updatedPackages.filter((p) => p.warehouseId === destWh.id && p.status === 'STORED_IN_RACK').slice(0, 5);
                avail.forEach((rp) => {
                  const idx = updatedPackages.findIndex((p) => p.id === rp.id);
                  if (idx >= 0) {
                    updatedPackages[idx] = { ...rp, truckId: truck.id, destinationWarehouseId: nextDest.id, bayId: bay?.id, transferProgress: 0 };
                  }
                });
              }
            }

            setTransientTruckTransform(truck.id, {
              x: bayCoords[0],
              y: 0,
              z: bayCoords[2],
              rotY: parkedRotY,
              speedKmh: 0
            });
            return {
              ...truck,
              status: nextStatus,
              bayOperationPhase: nextStatus,
              activeTransferPackageId: undefined,
              transferStepProgress: 0,
              currentWarehouseId: nextOrigin,
              destinationWarehouseId: nextDest.id,
              currentWaypointIndex: 0,
              position3D: [bayCoords[0], 0, bayCoords[2]] as [number, number, number],
              rotation3D: [0, parkedRotY, 0] as [number, number, number],
              telemetry: {
                ...truck.telemetry,
                speedKmh: 0,
                lastPingTimestamp: `Docked at ${destWh.code} Bay #${bayNumber} (${nextStatus === 'UNLOADING' ? 'Unloading Inbound Stock' : 'Loading Outbound Stock'})`
              }
            };
          }
        }

        // 3. TRUCKS IN TRANSIT ON HIGHWAY ROAD NETWORK
        if (truck.status === 'IN_TRANSIT') {
          const originId = truck.currentWarehouseId || state.warehouses[0].id;
          const destId = truck.destinationWarehouseId || state.warehouses[1].id;
          const isHeadingToCity = destId === CITY_OUTBOUND_DEST_ID;
          const destWh = updatedWarehouses.find((w) => w.id === destId);

          if (!destWh && !isHeadingToCity) return truck;

          const siteNet = generateProceduralRoadNetwork(state.activeSitePreset);
          const waypoints = siteNet[originId]?.[destId] || getRouteWaypoints(originId, destId, currentRegion);
          let wpIndex = truck.currentWaypointIndex ?? 0;

          let targetCoords: [number, number, number];

          if (wpIndex < waypoints.length) {
            // For the final apron approach waypoint, aim directly at the assigned bay's X coordinate
            // so trucks don't funnel through one shared center point.
            let wpX = waypoints[wpIndex].x;
            const wpZ = waypoints[wpIndex].z;
            if (wpIndex === waypoints.length - 1 && destWh && truck.assignedBayId) {
              const bay = destWh.dockingBays.find((b) => b.id === truck.assignedBayId);
              if (bay) {
                const bayCoords = getDockingBayWorldPosition(destWh, bay.bayNumber);
                wpX = bayCoords[0];
              }
            }
            targetCoords = [wpX, 0, wpZ];
          } else if (isHeadingToCity) {
            // Reached external city highway border: Turn around after delivering to city and return inbound via North Gate
            const nextWarehouse = state.warehouses[Math.floor(Math.random() * state.warehouses.length)];
            const nextMode: TrailerLoadMode = Math.random() < 0.4 ? 'EMPTY_FOR_LOADING' : 'FULL_UNLOAD_THEN_RELOAD';
            const refreshedTruck: Truck = {
              ...truck,
              status: 'IN_TRANSIT' as const,
              operationType: nextMode === 'EMPTY_FOR_LOADING' ? 'OUTBOUND_FULFILLMENT' : 'INBOUND_REPLENISHMENT',
              trailerLoadMode: nextMode,
              shipmentId: `SHP-2026-${Math.floor(100 + Math.random() * 899)}`,
              cargoWeightKg: nextMode === 'EMPTY_FOR_LOADING' ? 0 : 18600,
              currentWarehouseId: CITY_INBOUND_ORIGIN_ID,
              destinationWarehouseId: nextWarehouse.id,
              position3D: [-34, 0, 136] as [number, number, number],
              rotation3D: [0, Math.PI, 0] as [number, number, number],
              currentWaypointIndex: 0,
              telemetry: {
                ...truck.telemetry,
                speedKmh: 68,
                lastPingTimestamp: `City Delivery Complete -> Returning via North Security Gate`
              }
            };
            // Mark old outbound packages as DEPARTED and generate new inbound manifest if full
            updatedPackages = updatedPackages.map((p) =>
              p.truckId === truck.id && p.status === 'ON_OUTBOUND_TRUCK'
                ? { ...p, status: 'DEPARTED' as const, truckId: undefined }
                : p
            );
            if (nextMode !== 'EMPTY_FOR_LOADING') {
              updatedPackages.push(...generatePackagesForTruck(refreshedTruck, updatedWarehouses, 5));
            }
            return refreshedTruck;
          } else {
            if (truck.assignedBayId) {
              const bay = destWh!.dockingBays.find((b) => b.id === truck.assignedBayId);
              targetCoords = getDockingBayWorldPosition(destWh!, bay ? bay.bayNumber : 1);
            } else {
              const freeBay = destWh!.dockingBays.find(
                (b) =>
                  !b.isOccupied &&
                  !b.isMaintenanceLocked &&
                  !state.trucks.some((o) => o.id !== truck.id && o.assignedBayId === b.id)
              );
              if (freeBay) {
                freeBay.isOccupied = true;
                freeBay.dockedTruckId = truck.id;
                truck.assignedBayId = freeBay.id;
                targetCoords = getDockingBayWorldPosition(destWh!, freeBay.bayNumber);
              } else {
                const existingInQueue = state.trucks.filter(
                  (t) => t.status === 'WAITING_FOR_BAY' && t.destinationWarehouseId === destWh!.id
                ).length;
                const slot = truck.queuePosition || existingInQueue + 1;
                const stagingPos = getWarehouseWaitingStagingPosition(destWh!, slot);
                const distToStaging = Math.hypot(
                  stagingPos[0] - truck.position3D[0],
                  stagingPos[2] - truck.position3D[2]
                );

                if (distToStaging <= 1.5) {
                  return {
                    ...truck,
                    status: 'WAITING_FOR_BAY' as const,
                    queuePosition: slot,
                    telemetry: {
                      ...truck.telemetry,
                      speedKmh: 0,
                      lastPingTimestamp: `All ${destWh!.dockingBays.length} Bays Full -> Holding on Waiting Pad #${slot}`
                    }
                  };
                }
                targetCoords = stagingPos;
              }
            }
          }

          const dx = targetCoords[0] - truck.position3D[0];
          const dz = targetCoords[2] - truck.position3D[2];
          const dist = Math.sqrt(dx * dx + dz * dz);

          // 1. Enterprise Yard Mutex: Never enter a warehouse apron while another truck is reversing into a bay there
          const isApronBusyReversing = state.trucks.some(
            (other) =>
              other.id !== truck.id &&
              other.status === 'REVERSING_TO_BAY' &&
              other.destinationWarehouseId === destId
          );

          // 2. Proximity Collision Avoidance: Full-length 19m forward cone (4.5m lateral envelope for 16.3m articulated trucks)
          const otherTrucks = state.trucks.filter((other) => other.id !== truck.id);

          let vehicleAhead = isApronBusyReversing && wpIndex >= waypoints.length - 1;
          let emergencyStop = false;
          if (!vehicleAhead) {
            for (const other of otherTrucks) {
              const isOtherParked = other.status === 'LOADING' || other.status === 'UNLOADING';
              const vdx = other.position3D[0] - truck.position3D[0];
              const vdz = other.position3D[2] - truck.position3D[2];
              const vDist = Math.sqrt(vdx * vdx + vdz * vdz);
              const maxCheckDist = isOtherParked ? 12.0 : 16.5;
              const maxLateral = isOtherParked ? 2.2 : 2.8;

              if (vDist < maxCheckDist) {
                const forwardX = Math.sin(truck.rotation3D[1]);
                const forwardZ = Math.cos(truck.rotation3D[1]);
                const forwardProj = vdx * forwardX + vdz * forwardZ;
                const lateralDist = Math.abs(vdx * forwardZ - vdz * forwardX);

                if (forwardProj > 1.5 && lateralDist < maxLateral) {
                  // Deadlock breaker: if both trucks are stopped, lower ID has right-of-way
                  const bothStopped = (truck.telemetry.speedKmh || 0) < 2 && (other.telemetry.speedKmh || 0) < 2;
                  if (bothStopped && truck.id < other.id) {
                    continue;
                  }
                  vehicleAhead = true;
                  if (vDist < 10.5) {
                    emergencyStop = true;
                  }
                  break;
                }
              }
            }
          }

          // Realistic driving physics:
          // In standard highway cruising: 70-85 km/h
          // In yard or apron approach: 25-35 km/h
          // At inspection gate / WIM scale: 15-20 km/h
          // When trailing a vehicle ahead: slow down safely to match or yield
          const distToGate = Math.hypot(truck.position3D[0] - gateX, truck.position3D[2] - gateZ);
          const distToScale = Math.hypot(truck.position3D[0] - scaleX, truck.position3D[2] - scaleZ);
          const isAtInspectionStation = distToGate < 8.5 || distToScale < 8.5;

          if (distToGate < 7.0) {
            const recentlyLogged = newGateLogs.some(
              (g) => g.truckId === truck.id && g.station === 'SECURITY_GATE'
            );
            if (!recentlyLogged) {
              const truckPkgs = updatedPackages.filter((p) => p.truckId === truck.id);
              newGateLogs.unshift({
                id: `gate-${Date.now().toString(36)}-${truck.id}`,
                station: 'SECURITY_GATE',
                timestamp: formatSimTimestamp(),
                truckId: truck.id,
                plateNumber: truck.plateNumber,
                driverName: truck.driver.name,
                carrierCompany: truck.carrierCompany,
                fromCompany: truck.fromCompany,
                toCompany: truck.toCompany,
                shipmentId: truck.shipmentId,
                tareWeightKg: truck.tareWeightKg,
                cargoWeightKg: truck.cargoWeightKg,
                grossWeightKg: truck.tareWeightKg + truck.cargoWeightKg,
                packageCount: truckPkgs.length,
                trailerLoadMode: truck.trailerLoadMode,
                status: 'CLEARED'
              });
              updatedPackages = updatedPackages.map((p) =>
                p.truckId === truck.id && p.status === 'ON_INBOUND_TRUCK'
                  ? {
                      ...p,
                      status: 'AT_SECURITY_GATE' as const,
                      history: [
                        ...p.history,
                        createTrackingEvent(
                          'AT_SECURITY_GATE',
                          'North Security Gatehouse (ANPR)',
                          `Plate ${truck.plateNumber}`,
                          `Cleared Gate: ${truck.fromCompany} -> ${truck.toCompany} (${truck.cargoWeightKg.toLocaleString()} kg)`
                        )
                      ]
                    }
                  : p
              );
            }
          }

          if (distToScale < 7.0) {
            const recentlyLogged = newGateLogs.some(
              (g) => g.truckId === truck.id && g.station === 'WIM_SCALE'
            );
            if (!recentlyLogged) {
              const truckPkgs = updatedPackages.filter((p) => p.truckId === truck.id);
              const isOver = truck.cargoWeightKg > 24000;
              newGateLogs.unshift({
                id: `wim-${Date.now().toString(36)}-${truck.id}`,
                station: 'WIM_SCALE',
                timestamp: formatSimTimestamp(),
                truckId: truck.id,
                plateNumber: truck.plateNumber,
                driverName: truck.driver.name,
                carrierCompany: truck.carrierCompany,
                fromCompany: truck.fromCompany,
                toCompany: truck.toCompany,
                shipmentId: truck.shipmentId,
                tareWeightKg: truck.tareWeightKg,
                cargoWeightKg: truck.cargoWeightKg,
                grossWeightKg: truck.tareWeightKg + truck.cargoWeightKg,
                packageCount: truckPkgs.length,
                trailerLoadMode: truck.trailerLoadMode,
                status: isOver ? 'OVERWEIGHT_ALERT' : 'CLEARED'
              });
            }
          }
          const isNearDestination = !waypoints[wpIndex] || wpIndex >= waypoints.length - 1;

          const baseSpeedKmh = isAtInspectionStation
            ? 18
            : isNearDestination
              ? 28
              : 80;

          const phys = stepVehicleKinematics({
            truck,
            targetCoords,
            warehouses: updatedWarehouses,
            otherTrucks,
            desiredSpeedKmh: vehicleAhead ? 0 : baseSpeedKmh,
            reverseMode: false,
            dt: delta
          });

          let newX = truck.position3D[0];
          let newZ = truck.position3D[2];
          let smoothedAngle = phys.yaw;
          const effectiveSpeedKmh = phys.speedKmh;

          if (dist > 1.2) {
            newX = phys.x;
            newZ = phys.z;
          } else {
            if (wpIndex < waypoints.length) {
              wpIndex += 1;
            } else if (destWh) {
              // Arrived at bay apron pull-up spot -> transition smoothly to REVERSING_TO_BAY
              return {
                ...truck,
                status: 'REVERSING_TO_BAY' as const,
                telemetry: {
                  ...truck.telemetry,
                  speedKmh: 10,
                  lastPingTimestamp: `Aligned at ${destWh.code} Apron -> Reversing into Bay`
                }
              };
            }
          }

          setTransientTruckTransform(truck.id, {
            x: newX,
            y: truck.position3D[1],
            z: newZ,
            rotY: smoothedAngle,
            speedKmh: Math.round(effectiveSpeedKmh)
          });

          return {
            ...truck,
            currentWaypointIndex: wpIndex,
            position3D: [newX, truck.position3D[1], newZ] as [number, number, number],
            rotation3D: [0, smoothedAngle, 0] as [number, number, number],
            telemetry: {
              ...truck.telemetry,
              speedKmh: Math.round(effectiveSpeedKmh),
              fuelPercent: Math.max(10, Math.round(truck.telemetry.fuelPercent - 0.003 * delta)),
              lastPingTimestamp: isAtInspectionStation
                ? (distToGate < 7 ? 'Clearing North Security Checkpoint • ANPR Scanning' : 'Weigh-in-Motion Active • Compliance Pass')
                : truck.assignedBayId
                  ? `Approaching Assigned Bay`
                  : isHeadingToCity
                    ? `Outbound Transit -> Highway Corridor`
                    : `Highway Corridor (WP ${Math.min(wpIndex + 1, waypoints.length)}/${waypoints.length})`
            }
          };
        }

        return truck;
      });

      return {
        warehouses: updatedWarehouses,
        trucks: updatedTrucks,
        packages: updatedPackages,
        gateLogs: newGateLogs.slice(0, 30)
      };
    });
  },

  enterWarehouseInterior: (warehouseId) => {
    const wh = get().warehouses.find((w) => w.id === warehouseId);
    if (wh) {
      set({
        interiorWarehouseId: warehouseId,
        selectedEntity: { type: 'WAREHOUSE', id: warehouseId },
        cameraPreset: 'INTERIOR',
        cameraTarget: [wh.position3D[0], wh.position3D[1] + 3, wh.position3D[2]]
      });
    }
  },

  exitWarehouseInterior: () => {
    set({
      interiorWarehouseId: null,
      selectedRackZone: null,
      cameraPreset: 'ORBIT',
      cameraTarget: [0, 0, 0]
    });
  },

  toggleTheme: () => {
    const nextTheme = get().theme === 'dark' ? 'light' : 'dark';
    if (typeof document !== 'undefined') {
      if (nextTheme === 'light') {
        document.documentElement.classList.add('light');
      } else {
        document.documentElement.classList.remove('light');
      }
    }
    set({ theme: nextTheme });
  },

  setTheme: (theme) => {
    if (typeof document !== 'undefined') {
      if (theme === 'light') {
        document.documentElement.classList.add('light');
      } else {
        document.documentElement.classList.remove('light');
      }
    }
    set({ theme });
  },

  focusOnWarehouse: (warehouseId) => {
    const wh = get().warehouses.find((w) => w.id === warehouseId);
    if (wh) {
      set({
        selectedEntity: { type: 'WAREHOUSE', id: warehouseId },
        cameraTarget: [wh.position3D[0], wh.position3D[1] + 4, wh.position3D[2]]
      });
    }
  },

  focusOnTruck: (truckId) => {
    const trk = get().trucks.find((t) => t.id === truckId);
    if (trk) {
      set({
        selectedEntity: { type: 'TRUCK', id: truckId },
        cameraTarget: [trk.position3D[0], trk.position3D[1] + 2, trk.position3D[2]]
      });
    }
  },

  focusOnPackage: (packageId) => {
    const pkg = get().packages.find((p) => p.id === packageId);
    if (!pkg) return;

    let target: [number, number, number] = [0, 2, 0];
    if (
      (pkg.status === 'STORED_IN_RACK' || pkg.status === 'MOVING_TO_RACK' || pkg.status === 'PICKING_FROM_RACK') &&
      pkg.warehouseId &&
      pkg.rackZoneId
    ) {
      const wh = get().warehouses.find((w) => w.id === pkg.warehouseId);
      if (wh) {
        target = getRackSlotWorldPosition(wh, pkg.rackZoneId, pkg.shelfLevel || 1, pkg.slotIndex || 0);
      }
    } else if (pkg.truckId) {
      const trk = get().trucks.find((t) => t.id === pkg.truckId);
      if (trk) {
        target = [trk.position3D[0], trk.position3D[1] + 2, trk.position3D[2]];
      }
    }

    set({
      selectedEntity: { type: 'PACKAGE', id: packageId },
      cameraTarget: target
    });
  },

  toggleDockingBayMaintenance: (warehouseId, bayId) => {
    set((state) => ({
      warehouses: state.warehouses.map((wh) => {
        if (wh.id !== warehouseId) return wh;
        return {
          ...wh,
          dockingBays: wh.dockingBays.map((bay) => {
            if (bay.id !== bayId) return bay;
            const nextLocked = !bay.isMaintenanceLocked;
            return {
              ...bay,
              isMaintenanceLocked: nextLocked
            };
          })
        };
      })
    }));
  },

  expediteDockingBayDeparture: (warehouseId, bayId) => {
    let affectedTruckId: string | undefined;
    set((state) => {
      const updatedWarehouses = state.warehouses.map((wh) => {
        if (wh.id !== warehouseId) return wh;
        return {
          ...wh,
          dockingBays: wh.dockingBays.map((bay) => {
            if (bay.id !== bayId) return bay;
            affectedTruckId = bay.dockedTruckId;
            return {
              ...bay,
              isOccupied: false,
              dockedTruckId: undefined
            };
          })
        };
      });

      const updatedTrucks = state.trucks.map((t) => {
        if (t.id !== affectedTruckId) return t;
        const nextOp: CargoOperationType = t.operationType === 'INBOUND_REPLENISHMENT' ? 'OUTBOUND_FULFILLMENT' : 'INBOUND_REPLENISHMENT';
        return {
          ...t,
          status: 'IN_TRANSIT' as const,
          operationType: nextOp,
          assignedBayId: undefined,
          queuePosition: undefined,
          currentWaypointIndex: 0,
          telemetry: {
            ...t.telemetry,
            speedKmh: 85,
            lastPingTimestamp: 'EXPEDITED OVERRIDE: Emergency Bay Clear'
          }
        };
      });

      return {
        warehouses: updatedWarehouses,
        trucks: updatedTrucks
      };
    });
  },

  resetCamera: () => set({
    cameraTarget: [0, 0, 0],
    cameraPreset: 'ORBIT',
    selectedEntity: null,
    interiorWarehouseId: null,
    selectedRackZone: null
  })
}));
