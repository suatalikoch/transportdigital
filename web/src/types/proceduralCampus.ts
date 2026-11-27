import { Warehouse, EnterpriseRegionId } from './transport';
import { SiteLayoutPreset, WarehouseNodeConfig } from './siteLayout';

export interface Waypoint {
  x: number;
  z: number;
}

export const CITY_INBOUND_ORIGIN_ID = 'city-outside-inbound';
export const CITY_OUTBOUND_DEST_ID = 'city-outside-outbound';

/**
 * Calculates world coordinates of any docking bay door for any building shape and dimension
 */
export function getDockingBayWorldPosition(warehouse: Warehouse, bayNumber: number): [number, number, number] {
  const [wx, wy, wz] = warehouse.position3D;
  const [w, , d] = warehouse.dimensions;
  
  const isCrossDock = warehouse.facilityType === 'CROSS_DOCK_EXPRESS';
  const totalBays = warehouse.dockingBays.length || 4;
  const isDual = isCrossDock || totalBays > 4;
  const isBackBay = isDual && bayNumber > Math.ceil(totalBays / 2);

  const baysPerSide = isDual ? Math.ceil(totalBays / 2) : totalBays;
  const normalizedIndex = isDual ? ((bayNumber - 1) % baysPerSide) + 1 : bayNumber;

  const baySpacing = w / (baysPerSide + 1);
  const localX = -w / 2 + baySpacing * normalizedIndex;

  const worldX = wx + localX;
  const worldY = wy;
  const worldZ = isBackBay ? wz - d / 2 - 9.2 : wz + d / 2 + 9.2;

  return [worldX, worldY, worldZ];
}

/**
 * Calculates waiting/staging buffer positions outside warehouse apron
 */
export function getWarehouseWaitingStagingPosition(warehouse: Warehouse, queueSlot: number): [number, number, number] {
  const [wx, wy, wz] = warehouse.position3D;
  const [w, , d] = warehouse.dimensions;

  const slotSpacing = 6.0;
  const slotX = wx - w / 2 - 9.0;
  const slotZ = wz - d * 0.25 + (queueSlot - 1) * slotSpacing;

  return [slotX, wy, slotZ];
}

const roadNetworkCache = new WeakMap<SiteLayoutPreset, Record<string, Record<string, Waypoint[]>>>();

/**
 * Offsets a polyline path to the right-hand side by `laneOffsetMeters` (2-way traffic separation).
 */
function offsetPathRightHand(pts: Waypoint[], laneOffsetMeters = 2.8): Waypoint[] {
  if (pts.length < 2) return pts;
  return pts.map((pt, i) => {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    // Right-hand perpendicular normal in XZ plane (forward = (dx, dz), right = (-dz, dx))
    const nx = -dz / len;
    const nz = dx / len;
    return {
      x: +(pt.x + nx * laneOffsetMeters).toFixed(2),
      z: +(pt.z + nz * laneOffsetMeters).toFixed(2)
    };
  });
}

/**
 * Procedurally generates navigation road network between all buildings, city inbound and outbound.
 * Cached per SiteLayoutPreset reference to avoid per-frame allocations.
 */
export function generateProceduralRoadNetwork(preset: SiteLayoutPreset): Record<string, Record<string, Waypoint[]>> {
  const cached = roadNetworkCache.get(preset);
  if (cached) return cached;

  const network: Record<string, Record<string, Waypoint[]>> = {};
  const [gateX, , gateZ] = preset.securityGatePosition;
  const [scaleX, , scaleZ] = preset.wimScalePosition;

  const buildings = preset.buildings;

  // 1. City Inbound to each building (drives strictly on West Avenue x=-34 -> Boulevard z=16 or South Connector z=96)
  network[CITY_INBOUND_ORIGIN_ID] = {};
  buildings.forEach((b) => {
    const isSouthHub = b.position3D[2] > 25;
    if (isSouthHub) {
      network[CITY_INBOUND_ORIGIN_ID][b.id] = [
        { x: -34, z: 140 },
        { x: -34, z: 114 }, // North Security Gatehouse
        { x: -34, z: 96 }, // Turn onto South Apron Connector
        { x: b.position3D[0], z: 96 }
      ];
    } else {
      network[CITY_INBOUND_ORIGIN_ID][b.id] = [
        { x: -34, z: 140 },
        { x: -34, z: 114 }, // North Security Gatehouse
        { x: -34, z: 16 }, // Drive up West Ave to Main Boulevard
        { x: b.position3D[0], z: 16 },
        { x: b.position3D[0], z: b.position3D[2] + b.dimensions[2] / 2 + 20 }
      ];
    }
  });

  // 2. Building to Building and Building to City Outbound (drives strictly on orthogonal asphalt corridors)
  buildings.forEach((b1) => {
    network[b1.id] = {};
    const isB1South = b1.position3D[2] > 25;
    const b1ExitZ = isB1South ? 96 : 16;

    // To outside city (via East Outbound Avenue x=+34 & WIM Scale)
    network[b1.id][CITY_OUTBOUND_DEST_ID] = [
      { x: b1.position3D[0], z: b1ExitZ },
      { x: 34, z: b1ExitZ },
      { x: 34, z: 114 }, // WIM Scale
      { x: 34, z: 140 }
    ];

    // Inter-building connections (offset +3.0m to right-hand lane on 12m asphalt)
    buildings.forEach((b2) => {
      if (b1.id === b2.id) return;
      const isB2South = b2.position3D[2] > 25;
      const b2EntryZ = isB2South ? 96 : 16;

      const rawPath: Waypoint[] = [
        { x: b1.position3D[0], z: b1ExitZ }
      ];

      if (b1ExitZ !== b2EntryZ) {
        const connectorX = b1ExitZ < b2EntryZ ? -34 : 34;
        rawPath.push({ x: connectorX, z: b1ExitZ });
        rawPath.push({ x: connectorX, z: b2EntryZ });
      }

      rawPath.push({ x: b2.position3D[0], z: b2EntryZ });
      if (!isB2South) {
        rawPath.push({ x: b2.position3D[0], z: b2.position3D[2] + b2.dimensions[2] / 2 + 20 });
      }

      network[b1.id][b2.id] = offsetPathRightHand(rawPath, 3.0);
    });
  });

  roadNetworkCache.set(preset, network);
  return network;
}

/**
 * Transforms WarehouseNodeConfig into full interactive Warehouse data model
 */
export function buildWarehousesFromPreset(preset: SiteLayoutPreset, regionId: EnterpriseRegionId = 'EUROPE_CENTRAL'): Warehouse[] {
  return preset.buildings.map((b) => {
    const isDual = b.bayPlacement === 'DUAL';
    const dockingBays = Array.from({ length: b.bayCount }, (_, i) => {
      const bayNum = i + 1;
      const isBack = isDual && bayNum > Math.ceil(b.bayCount / 2);
      return {
        id: `bay-${b.id}-${bayNum}`,
        bayNumber: bayNum,
        isOccupied: false,
        operationMode: (isBack ? 'OUTBOUND_LOAD' : 'INBOUND_UNLOAD') as 'INBOUND_UNLOAD' | 'OUTBOUND_LOAD'
      };
    });

    return {
      id: b.id,
      code: b.code,
      name: b.name,
      city: b.city,
      country: b.country,
      regionId,
      facilityType: b.facilityType,
      totalCapacityUnits: b.totalCapacityUnits,
      currentOccupancyUnits: Math.round(b.totalCapacityUnits * 0.65),
      activeTruckCount: 2,
      inboundUnitsToday: 4200,
      outboundUnitsToday: 3800,
      dockingBays,
      position3D: b.position3D,
      dimensions: b.dimensions,
      color: b.color
    };
  });
}
