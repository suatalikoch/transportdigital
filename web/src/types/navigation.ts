import { Warehouse, EnterpriseRegionId } from './transport';

export interface Waypoint {
  x: number;
  z: number;
}

export function getDockingBayWorldPosition(warehouse: Warehouse, bayNumber: number): [number, number, number] {
  const [wx, wy, wz] = warehouse.position3D;
  const [w, , d] = warehouse.dimensions;
  
  // Dual-sided cross dock check (e.g. WH-03-MED)
  const isCrossDock = warehouse.facilityType === 'CROSS_DOCK_EXPRESS';
  const isBackBay = isCrossDock && bayNumber > 2;

  const baysPerSide = isCrossDock ? 2 : warehouse.dockingBays.length;
  const normalizedBayIndex = isCrossDock ? ((bayNumber - 1) % 2) + 1 : bayNumber;

  const baySpacing = w / (baysPerSide + 1);
  const localX = -w / 2 + baySpacing * normalizedBayIndex;

  const worldX = wx + localX;
  const worldY = wy;
  const worldZ = isBackBay ? wz - d / 2 - 9.2 : wz + d / 2 + 9.2;

  return [worldX, worldY, worldZ];
}

export function getWarehouseWaitingStagingPosition(warehouse: Warehouse, queueSlot: number): [number, number, number] {
  const [wx, wy, wz] = warehouse.position3D;
  const [w, , d] = warehouse.dimensions;

  const slotSpacing = 6.0;
  const slotX = wx - w / 2 - 9.0;
  const slotZ = wz - d * 0.25 + (queueSlot - 1) * slotSpacing;

  return [slotX, wy, slotZ];
}

/**
 * Enterprise Regional Highway Road Corridors
 * Defines dedicated safe navigation networks connecting the expanded master campus.
 * Campus Layout:
 * - External City / Highway Interchange at [0, 0, 110]
 * - North Inbound Security Checkpoint at [-24, 0, 68] (Lane through X: -24, Z: 68)
 * - South Outbound WIM Scale Station at [24, 0, 68] (Lane through X: 24, Z: 68)
 * - WH-01 (Nordic Bulk Depot) at [-46, 0, -22] (Apron at Z: 6 to 18)
 * - WH-02 (Rhine Cold-Chain) at [46, 0, -20] (Apron at Z: 6 to 18)
 * - WH-03 (Express Cross-Dock) at [0, 0, 42] (Front Apron at Z: 58, Rear Apron at Z: 24)
 *
 * Dedicated Outside City Nodes:
 * - 'city-outside-inbound': Origin for long-haul trucks arriving from the regional metropolitan highway
 * - 'city-outside-outbound': Destination for trucks dispatched onto the global highway network
 */
export const CITY_INBOUND_ORIGIN_ID = 'city-outside-inbound';
export const CITY_OUTBOUND_DEST_ID = 'city-outside-outbound';

export const REGIONAL_HIGHWAY_NETWORKS: Record<EnterpriseRegionId, Record<string, Record<string, Waypoint[]>>> = {
  // 1. EUROPE DIVISION
  EUROPE_CENTRAL: {
    // Trucks entering from outside city -> must clear North Security Gatehouse at [-24, 68]
    [CITY_INBOUND_ORIGIN_ID]: {
      'wh-north-hub': [
        { x: -24, z: 105 },
        { x: -24, z: 82 },
        { x: -24, z: 68 }, // North Security Gatehouse Scan
        { x: -24, z: 54 },
        { x: -46, z: 40 },
        { x: -46, z: 20 },
        { x: -46, z: 6 }
      ],
      'wh-central-port': [
        { x: -24, z: 105 },
        { x: -24, z: 82 },
        { x: -24, z: 68 }, // North Security Gatehouse Scan
        { x: -24, z: 54 },
        { x: -10, z: 40 },
        { x: 0, z: 18 },
        { x: 26, z: 18 },
        { x: 46, z: 18 },
        { x: 46, z: 10 }
      ],
      'wh-south-terminal': [
        { x: -24, z: 105 },
        { x: -24, z: 82 },
        { x: -24, z: 68 }, // North Security Gatehouse Scan
        { x: -24, z: 58 },
        { x: -10, z: 58 },
        { x: -4, z: 58 }
      ]
    },

    // Trucks leaving warehouse terminal to outside city -> must pass South WIM Scale Station at [24, 68]
    'wh-north-hub': {
      [CITY_OUTBOUND_DEST_ID]: [
        { x: -46, z: 6 },
        { x: -46, z: 28 },
        { x: -28, z: 42 },
        { x: 0, z: 48 },
        { x: 24, z: 54 },
        { x: 24, z: 68 }, // Automated WIM Scale Axle Check
        { x: 24, z: 85 },
        { x: 24, z: 108 }
      ],
      'wh-central-port': [
        { x: -46, z: 6 },
        { x: -46, z: 20 },
        { x: -26, z: 20 },
        { x: 0, z: 12 },
        { x: 26, z: 20 },
        { x: 46, z: 20 },
        { x: 46, z: 10 }
      ],
      'wh-south-terminal': [
        { x: -46, z: 6 },
        { x: -46, z: 28 },
        { x: -28, z: 42 },
        { x: -28, z: 58 },
        { x: -8, z: 58 },
        { x: -4, z: 58 }
      ]
    },

    'wh-central-port': {
      [CITY_OUTBOUND_DEST_ID]: [
        { x: 46, z: 10 },
        { x: 46, z: 28 },
        { x: 24, z: 42 },
        { x: 24, z: 68 }, // Automated WIM Scale Axle Check
        { x: 24, z: 85 },
        { x: 24, z: 108 }
      ],
      'wh-north-hub': [
        { x: 46, z: 10 },
        { x: 46, z: 20 },
        { x: 26, z: 20 },
        { x: 0, z: 12 },
        { x: -26, z: 20 },
        { x: -46, z: 20 },
        { x: -46, z: 6 }
      ],
      'wh-south-terminal': [
        { x: 46, z: 10 },
        { x: 46, z: 28 },
        { x: 24, z: 42 },
        { x: 16, z: 58 },
        { x: 8, z: 58 },
        { x: 4, z: 58 }
      ]
    },

    'wh-south-terminal': {
      [CITY_OUTBOUND_DEST_ID]: [
        { x: 4, z: 58 },
        { x: 14, z: 58 },
        { x: 24, z: 58 },
        { x: 24, z: 68 }, // Automated WIM Scale Axle Check
        { x: 24, z: 85 },
        { x: 24, z: 108 }
      ],
      'wh-north-hub': [
        { x: -4, z: 58 },
        { x: -14, z: 58 },
        { x: -28, z: 58 },
        { x: -28, z: 28 },
        { x: -46, z: 20 },
        { x: -46, z: 6 }
      ],
      'wh-central-port': [
        { x: 4, z: 58 },
        { x: 14, z: 58 },
        { x: 28, z: 42 },
        { x: 28, z: 28 },
        { x: 46, z: 20 },
        { x: 46, z: 10 }
      ]
    }
  },

  // 2. NORTH AMERICA DIVISION
  NORTH_AMERICA: {
    [CITY_INBOUND_ORIGIN_ID]: {
      'wh-na-chicago': [
        { x: -24, z: 105 }, { x: -24, z: 68 }, { x: -46, z: 20 }, { x: -46, z: 6 }
      ],
      'wh-na-la': [
        { x: -24, z: 105 }, { x: -24, z: 68 }, { x: 0, z: 18 }, { x: 46, z: 18 }, { x: 46, z: 10 }
      ],
      'wh-na-dallas': [
        { x: -24, z: 105 }, { x: -24, z: 68 }, { x: -10, z: 58 }, { x: -4, z: 58 }
      ]
    },
    'wh-na-chicago': {
      [CITY_OUTBOUND_DEST_ID]: [
        { x: -46, z: 6 }, { x: 0, z: 48 }, { x: 24, z: 68 }, { x: 24, z: 108 }
      ],
      'wh-na-dallas': [
        { x: -46, z: 6 }, { x: -46, z: 28 }, { x: -28, z: 58 }, { x: -4, z: 58 }
      ],
      'wh-na-la': [
        { x: -46, z: 6 }, { x: -46, z: 20 }, { x: 0, z: 12 }, { x: 46, z: 20 }, { x: 46, z: 10 }
      ]
    },
    'wh-na-la': {
      [CITY_OUTBOUND_DEST_ID]: [
        { x: 46, z: 10 }, { x: 24, z: 42 }, { x: 24, z: 68 }, { x: 24, z: 108 }
      ],
      'wh-na-chicago': [
        { x: 46, z: 10 }, { x: 46, z: 20 }, { x: 0, z: 12 }, { x: -46, z: 20 }, { x: -46, z: 6 }
      ],
      'wh-na-dallas': [
        { x: 46, z: 10 }, { x: 46, z: 28 }, { x: 16, z: 58 }, { x: 4, z: 58 }
      ]
    },
    'wh-na-dallas': {
      [CITY_OUTBOUND_DEST_ID]: [
        { x: 4, z: 58 }, { x: 24, z: 58 }, { x: 24, z: 68 }, { x: 24, z: 108 }
      ],
      'wh-na-chicago': [
        { x: -4, z: 58 }, { x: -28, z: 58 }, { x: -46, z: 20 }, { x: -46, z: 6 }
      ],
      'wh-na-la': [
        { x: 4, z: 58 }, { x: 28, z: 42 }, { x: 46, z: 20 }, { x: 46, z: 10 }
      ]
    }
  },

  // 3. ASIA-PACIFIC DIVISION
  ASIA_PACIFIC: {
    [CITY_INBOUND_ORIGIN_ID]: {
      'wh-apac-tokyo': [
        { x: -24, z: 105 }, { x: -24, z: 68 }, { x: -46, z: 20 }, { x: -46, z: 6 }
      ],
      'wh-apac-shanghai': [
        { x: -24, z: 105 }, { x: -24, z: 68 }, { x: 0, z: 18 }, { x: 46, z: 18 }, { x: 46, z: 10 }
      ],
      'wh-apac-singapore': [
        { x: -24, z: 105 }, { x: -24, z: 68 }, { x: -10, z: 58 }, { x: -4, z: 58 }
      ]
    },
    'wh-apac-tokyo': {
      [CITY_OUTBOUND_DEST_ID]: [
        { x: -46, z: 6 }, { x: 0, z: 48 }, { x: 24, z: 68 }, { x: 24, z: 108 }
      ],
      'wh-apac-shanghai': [
        { x: -46, z: 6 }, { x: -46, z: 20 }, { x: 0, z: 12 }, { x: 46, z: 20 }, { x: 46, z: 10 }
      ],
      'wh-apac-singapore': [
        { x: -46, z: 6 }, { x: -46, z: 28 }, { x: -28, z: 58 }, { x: -4, z: 58 }
      ]
    },
    'wh-apac-shanghai': {
      [CITY_OUTBOUND_DEST_ID]: [
        { x: 46, z: 10 }, { x: 24, z: 42 }, { x: 24, z: 68 }, { x: 24, z: 108 }
      ],
      'wh-apac-tokyo': [
        { x: 46, z: 10 }, { x: 46, z: 20 }, { x: 0, z: 12 }, { x: -46, z: 20 }, { x: -46, z: 6 }
      ],
      'wh-apac-singapore': [
        { x: 46, z: 10 }, { x: 46, z: 28 }, { x: 16, z: 58 }, { x: 4, z: 58 }
      ]
    },
    'wh-apac-singapore': {
      [CITY_OUTBOUND_DEST_ID]: [
        { x: 4, z: 58 }, { x: 24, z: 58 }, { x: 24, z: 68 }, { x: 24, z: 108 }
      ],
      'wh-apac-tokyo': [
        { x: -4, z: 58 }, { x: -28, z: 58 }, { x: -46, z: 20 }, { x: -46, z: 6 }
      ],
      'wh-apac-shanghai': [
        { x: 4, z: 58 }, { x: 28, z: 42 }, { x: 46, z: 20 }, { x: 46, z: 10 }
      ]
    }
  }
};

export function getRouteWaypoints(originId: string, destinationId: string, region: EnterpriseRegionId = 'EUROPE_CENTRAL'): Waypoint[] {
  const regionNetwork = REGIONAL_HIGHWAY_NETWORKS[region] || REGIONAL_HIGHWAY_NETWORKS['EUROPE_CENTRAL'];
  if (regionNetwork[originId]?.[destinationId]) {
    return regionNetwork[originId][destinationId];
  }
  return [
    { x: -28, z: 28 },
    { x: -28, z: 62 }
  ];
}
