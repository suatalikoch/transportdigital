import {
  TrackablePackage,
  Truck,
  Warehouse,
  HandlingMethod,
  PackageStatus,
  PackageTrackingEvent
} from './transport';

export const RACK_ROWS = [-10, 0, 10] as const;
export const RACK_COLS = [-12, -4, 4, 12] as const;
export const SHELF_LEVELS = [1.8, 4.2, 6.6] as const;
export const SLOT_OFFSETS: readonly [number, number][] = [
  [-0.8, -0.9],
  [0.8, -0.9],
  [-0.8, 0.9],
  [0.8, 0.9]
];

const PACKAGE_COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#a855f7', '#fb7185', '#f97316'];
const HANDLING_METHODS: HandlingMethod[] = ['ELECTRIC_FORKLIFT', 'MANUAL_PALLET_JACK', 'HUMAN_CARRY'];

export const COMPANY_DIRECTORY = [
  'Nordic Semiconductor AB',
  'Bosch Mobility GmbH',
  'Siemens Energy AG',
  'Roche Pharma Cold-Chain',
  'Airbus Aerostructures SAS',
  'Volvo Powertrain Corp',
  'Infineon Technologies AG',
  'Maersk European Logistics',
  'DHL Supply Chain EMEA',
  'Kuehne+Nagel International'
];

export function formatSimTimestamp(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

export function getRackSlotLocalPosition(
  rackZoneId: string,
  shelfLevel = 1,
  slotIndex = 0
): [number, number, number] {
  // rackZoneId format: "Zone-A1" .. "Zone-C4"
  const match = /^Zone-([A-C])([1-4])$/.exec(rackZoneId);
  const rowIdx = match ? match[1].charCodeAt(0) - 65 : 0;
  const colIdx = match ? Number(match[2]) - 1 : 0;
  const sIdx = Math.max(0, Math.min(2, (shelfLevel || 1) - 1));
  const slIdx = Math.max(0, Math.min(3, slotIndex || 0));

  const rowX = RACK_ROWS[rowIdx] ?? 0;
  const rackZ = RACK_COLS[colIdx] ?? 0;
  const shelfY = SHELF_LEVELS[sIdx] ?? 1.8;
  const [px, pz] = SLOT_OFFSETS[slIdx] ?? [-0.8, -0.9];

  return [rowX + px, shelfY + 0.65, rackZ + pz];
}

export function getRackSlotWorldPosition(
  warehouse: Warehouse,
  rackZoneId: string,
  shelfLevel = 1,
  slotIndex = 0
): [number, number, number] {
  const [lx, ly, lz] = getRackSlotLocalPosition(rackZoneId, shelfLevel, slotIndex);
  return [
    warehouse.position3D[0] + lx,
    warehouse.position3D[1] + ly,
    warehouse.position3D[2] + lz
  ];
}

let pkgCounter = 1000;

export function nextPackageId(): string {
  pkgCounter += 1;
  return `PKG-${pkgCounter}`;
}

export function createTrackingEvent(
  status: PackageStatus,
  location: string,
  actor: string,
  note: string
): PackageTrackingEvent {
  return {
    timestamp: formatSimTimestamp(),
    status,
    location,
    actor,
    note
  };
}

export function assignRackSlot(index: number): {
  rackZoneId: string;
  shelfLevel: number;
  slotIndex: number;
} {
  const rowLetter = String.fromCharCode(65 + (index % 3)); // A, B, C
  const colNum = (Math.floor(index / 3) % 4) + 1; // 1..4
  const shelfLevel = (Math.floor(index / 12) % 3) + 1; // 1..3
  const slotIndex = index % 4;
  return {
    rackZoneId: `Zone-${rowLetter}${colNum}`,
    shelfLevel,
    slotIndex
  };
}

export function generatePackagesForTruck(
  truck: Truck,
  warehouses: Warehouse[],
  count = 6
): TrackablePackage[] {
  const destWh = warehouses.find((w) => w.id === truck.destinationWarehouseId) || warehouses[0];
  const originWhId = truck.currentWarehouseId || warehouses[0]?.id || 'city-outside-inbound';
  const isLoading = truck.status === 'LOADING' || truck.trailerLoadMode === 'EMPTY_FOR_LOADING';

  const result: TrackablePackage[] = [];
  for (let i = 0; i < count; i++) {
    const id = nextPackageId();
    const slot = assignRackSlot(i + Math.floor(Math.random() * 12));
    const handlingMethod = HANDLING_METHODS[i % HANDLING_METHODS.length];
    const weightKg = Math.round((truck.cargoWeightKg || 12000) / Math.max(1, count));
    const status: PackageStatus = isLoading
      ? 'STORED_IN_RACK'
      : 'ON_INBOUND_TRUCK';

    result.push({
      id,
      trackingCode: `TRK-${id.slice(4)}-${(i + 1).toString().padStart(2, '0')}`,
      shipmentId: truck.shipmentId,
      sku: `SKU-${(4100 + i * 37) % 9999}`,
      description: `${truck.cargoDescription} (Unit #${i + 1})`,
      weightKg: Math.max(250, weightKg),
      fromCompany: truck.fromCompany,
      toCompany: truck.toCompany,
      originWarehouseId: originWhId,
      destinationWarehouseId: destWh.id,
      truckId: truck.id,
      warehouseId: isLoading ? truck.currentWarehouseId : destWh.id,
      bayId: truck.assignedBayId,
      rackZoneId: slot.rackZoneId,
      shelfLevel: slot.shelfLevel,
      slotIndex: slot.slotIndex,
      status,
      handlingMethod,
      transferProgress: 0,
      color: PACKAGE_COLORS[i % PACKAGE_COLORS.length],
      history: [
        createTrackingEvent(
          status,
          isLoading ? `${destWh.code} ${slot.rackZoneId}` : `Trailer ${truck.plateNumber}`,
          truck.carrierCompany,
          isLoading
            ? `Staged in ${slot.rackZoneId} Shelf ${slot.shelfLevel} for ${truck.plateNumber}`
            : `Loaded at ${truck.fromCompany} onto ${truck.plateNumber} (${truck.driver.name})`
        )
      ]
    });
  }
  return result;
}

export function seedInitialPackages(
  trucks: Truck[],
  warehouses: Warehouse[]
): TrackablePackage[] {
  const packages: TrackablePackage[] = [];

  // 1. Seed packages for every active truck
  trucks.forEach((truck) => {
    const count = truck.trailerLoadMode === 'EMPTY_FOR_LOADING' ? 5 : 6;
    packages.push(...generatePackagesForTruck(truck, warehouses, count));
  });

  // 2. Seed baseline stored rack inventory in each warehouse so racks are populated & clickable
  warehouses.forEach((wh, whIdx) => {
    for (let i = 0; i < 8; i++) {
      const id = nextPackageId();
      const slot = assignRackSlot(i * 2 + whIdx);
      const fromComp = COMPANY_DIRECTORY[(whIdx + i) % COMPANY_DIRECTORY.length];
      const toComp = COMPANY_DIRECTORY[(whIdx + i + 3) % COMPANY_DIRECTORY.length];
      packages.push({
        id,
        trackingCode: `TRK-${id.slice(4)}-WH`,
        shipmentId: `SHP-2026-${300 + whIdx * 20 + i}`,
        sku: `SKU-${7700 + i * 13}`,
        description:
          wh.facilityType === 'COLD_CHAIN_VAULT'
            ? `Cryo-Biologics Pallet #${i + 1}`
            : wh.facilityType === 'CROSS_DOCK_EXPRESS'
              ? `Express Parcel Crate #${i + 1}`
              : `Industrial Hardware Crate #${i + 1}`,
        weightKg: 650 + (i % 4) * 180,
        fromCompany: fromComp,
        toCompany: toComp,
        originWarehouseId: wh.id,
        destinationWarehouseId: warehouses[(whIdx + 1) % warehouses.length].id,
        warehouseId: wh.id,
        rackZoneId: slot.rackZoneId,
        shelfLevel: slot.shelfLevel,
        slotIndex: slot.slotIndex,
        status: 'STORED_IN_RACK',
        handlingMethod: HANDLING_METHODS[i % HANDLING_METHODS.length],
        transferProgress: 1,
        color: PACKAGE_COLORS[(i + whIdx) % PACKAGE_COLORS.length],
        history: [
          createTrackingEvent(
            'STORED_IN_RACK',
            `${wh.code} ${slot.rackZoneId} S${slot.shelfLevel}`,
            'Warehouse Putaway System',
            `Stored in ${wh.name} (${slot.rackZoneId}, Shelf ${slot.shelfLevel})`
          )
        ]
      });
    }
  });

  return packages;
}
