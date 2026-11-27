export type TransportStatus = 'IN_TRANSIT' | 'REVERSING_TO_BAY' | 'WAITING_FOR_BAY' | 'LOADING' | 'UNLOADING' | 'MAINTENANCE' | 'IDLE';

export type EnterpriseRegionId = 'EUROPE_CENTRAL' | 'NORTH_AMERICA' | 'ASIA_PACIFIC';

// Logistics Traffic Type: Inbound (delivering stock to replenish warehouse) or Outbound (carrying stock to customers/destinations)
export type CargoOperationType = 'INBOUND_REPLENISHMENT' | 'OUTBOUND_FULFILLMENT';

export interface EnterpriseRegion {
  id: EnterpriseRegionId;
  name: string;
  flag: string;
  countrySummary: string;
  currency: string;
  headquartersCity: string;
  activeFleetCount: number;
  totalFacilities: number;
}

export interface Driver {
  id: string;
  name: string;
  avatarUrl?: string;
  licenseNumber: string;
  safetyRating: number; // 0 - 5.0
  hoursOnDuty: number;
  contactNumber: string;
}

export interface Telemetry {
  speedKmh: number;
  fuelPercent: number;
  engineTempCelsius: number;
  cargoTempCelsius?: number;
  latitude: number;
  longitude: number;
  headingDegrees: number;
  lastPingTimestamp: string;
}

export type TrailerLoadMode = 'EMPTY_FOR_LOADING' | 'FULL_FOR_UNLOADING' | 'FULL_UNLOAD_THEN_RELOAD';

export type PackageStatus =
  | 'ON_INBOUND_TRUCK'
  | 'AT_SECURITY_GATE'
  | 'UNLOADING_FROM_TRUCK'
  | 'MOVING_TO_RACK'
  | 'STORED_IN_RACK'
  | 'PICKING_FROM_RACK'
  | 'LOADING_TO_TRUCK'
  | 'ON_OUTBOUND_TRUCK'
  | 'DEPARTED';

export type HandlingMethod = 'ELECTRIC_FORKLIFT' | 'MANUAL_PALLET_JACK' | 'HUMAN_CARRY';

export interface PackageTrackingEvent {
  timestamp: string;
  status: PackageStatus;
  location: string;
  actor: string;
  note: string;
}

export interface TrackablePackage {
  id: string;
  trackingCode: string;
  shipmentId: string;
  sku: string;
  description: string;
  weightKg: number;
  fromCompany: string;
  toCompany: string;
  originWarehouseId: string;
  destinationWarehouseId: string;
  truckId?: string;
  warehouseId?: string;
  bayId?: string;
  rackZoneId?: string; // e.g., Zone-A1 .. Zone-C4
  shelfLevel?: number; // 1, 2, 3
  slotIndex?: number; // 0..3
  status: PackageStatus;
  handlingMethod: HandlingMethod;
  transferProgress: number; // 0..1 during active bay->rack or rack->bay movement
  color: string;
  history: PackageTrackingEvent[];
}

export interface GateLogEntry {
  id: string;
  station: 'SECURITY_GATE' | 'WIM_SCALE';
  timestamp: string;
  truckId: string;
  plateNumber: string;
  driverName: string;
  carrierCompany: string;
  fromCompany: string;
  toCompany: string;
  shipmentId: string;
  tareWeightKg: number;
  cargoWeightKg: number;
  grossWeightKg: number;
  packageCount: number;
  trailerLoadMode: TrailerLoadMode;
  status: 'CLEARED' | 'OVERWEIGHT_ALERT';
}

export interface Truck {
  id: string;
  plateNumber: string;
  model: string;
  carrierCompany: string;
  fromCompany: string;
  toCompany: string;
  shipmentId: string;
  tareWeightKg: number;
  trailerLoadMode: TrailerLoadMode;
  bayOperationPhase?: 'UNLOADING' | 'LOADING';
  activeTransferPackageId?: string;
  transferStepProgress?: number; // 0..1 for current one-by-one package
  status: TransportStatus;
  operationType: CargoOperationType; // INBOUND (Stocking warehouse) vs OUTBOUND (Depleting warehouse)
  driver: Driver;
  regionId: EnterpriseRegionId;
  currentWarehouseId?: string;
  destinationWarehouseId?: string;
  assignedBayId?: string;
  queuePosition?: number;
  cargoWeightKg: number;
  maxWeightKg: number;
  cargoDescription: string;
  palletUnitsCount: number; // Stock units being transferred
  telemetry: Telemetry;
  // 3D world positioning for the interactive digital twin
  position3D: [number, number, number];
  rotation3D: [number, number, number];
  color: string;
  currentWaypointIndex?: number;
}

export interface DockingBay {
  id: string;
  bayNumber: number;
  isOccupied: boolean;
  isMaintenanceLocked?: boolean; // Emergency lockdown / maintenance seal
  dockedTruckId?: string;
  operationMode?: 'INBOUND_UNLOAD' | 'OUTBOUND_LOAD';
}

export type WarehouseFacilityType = 'BULK_RECEIVING' | 'COLD_CHAIN_VAULT' | 'CROSS_DOCK_EXPRESS';

export interface Warehouse {
  id: string;
  code: string;
  name: string;
  city: string;
  country: string;
  regionId: EnterpriseRegionId;
  facilityType?: WarehouseFacilityType;
  totalCapacityUnits: number;
  currentOccupancyUnits: number;
  activeTruckCount: number;
  inboundUnitsToday: number;
  outboundUnitsToday: number;
  dockingBays: DockingBay[];
  // 3D world placement
  position3D: [number, number, number];
  dimensions: [number, number, number]; // width, height, depth
  color: string;
}

export type SelectedEntity = 
  | { type: 'WAREHOUSE'; id: string }
  | { type: 'TRUCK'; id: string }
  | { type: 'DRIVER'; id: string }
  | { type: 'PACKAGE'; id: string }
  | null;
