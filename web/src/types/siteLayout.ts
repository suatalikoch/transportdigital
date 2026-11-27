import { WarehouseFacilityType } from './transport';

export type BayPlacementSide = 'FRONT' | 'BACK' | 'DUAL';

export interface WarehouseNodeConfig {
  id: string;
  code: string;
  name: string;
  city: string;
  country: string;
  facilityType: WarehouseFacilityType;
  position3D: [number, number, number];
  dimensions: [number, number, number]; // [width, height, depth]
  color: string;
  totalCapacityUnits: number;
  bayCount: number;
  bayPlacement: BayPlacementSide;
}

export interface SiteLayoutPreset {
  id: string;
  name: string;
  badge: string;
  description: string;
  groundDimensions: [number, number]; // [width, depth]
  hasSkybridges: boolean;
  securityGatePosition: [number, number, number];
  wimScalePosition: [number, number, number];
  skybridgeConnections: [string, string][]; // Pairs of warehouse IDs connected by skybridges
  buildings: WarehouseNodeConfig[];
}

/**
 * Enterprise Production Presets:
 * 1. MASTER_CAMPUS: 3 specialized facilities with elevated AGV skybridges and dual-sided cross-docking.
 * 2. MEGA_DISTRIBUTION_CENTER: Single massive 18-bay cross-dock linear facility with dual-apron circulation.
 * 3. TWIN_PHARMA_VAULT: 2 high-density cold-chain storage depots with dedicated staging lanes.
 * 4. QUAD_REGIONAL_CLUSTER: 4 modular logistics pods arranged in a quad-grid.
 */
export const SITE_LAYOUT_PRESETS: Record<string, SiteLayoutPreset> = {
  MASTER_CAMPUS: {
    id: 'MASTER_CAMPUS',
    name: 'Tri-Terminal Master Campus',
    badge: '3 Hubs • Skybridge',
    description: 'Master logistics campus with Bulk Depot, Cold-Chain Vault, Express Cross-Dock and overhead AGV monorails.',
    groundDimensions: [200, 220],
    hasSkybridges: true,
    securityGatePosition: [-29, 0, 114],
    wimScalePosition: [29, 0, 114],
    skybridgeConnections: [
      ['wh-north-hub', 'wh-central-port'],
      ['wh-central-port', 'wh-south-terminal'],
      ['wh-north-hub', 'wh-south-terminal']
    ],
    buildings: [
      {
        id: 'wh-north-hub',
        code: 'WH-01-NORDIC',
        name: 'Nordic Bulk Receiving Depot',
        city: 'Stockholm',
        country: 'Sweden',
        facilityType: 'BULK_RECEIVING',
        position3D: [-62, 0, -48],
        dimensions: [36, 11, 44],
        color: '#007AFF',
        totalCapacityUnits: 80000,
        bayCount: 3,
        bayPlacement: 'FRONT'
      },
      {
        id: 'wh-central-port',
        code: 'WH-02-RHINE',
        name: 'Rhine Cold-Chain Storage Vault',
        city: 'Duisburg',
        country: 'Germany',
        facilityType: 'COLD_CHAIN_VAULT',
        position3D: [62, 0, -48],
        dimensions: [36, 12, 44],
        color: '#34C759',
        totalCapacityUnits: 95000,
        bayCount: 4,
        bayPlacement: 'FRONT'
      },
      {
        id: 'wh-south-terminal',
        code: 'WH-03-MED',
        name: 'Mediterranean Express Cross-Dock',
        city: 'Valencia',
        country: 'Spain',
        facilityType: 'CROSS_DOCK_EXPRESS',
        position3D: [0, 0, 56],
        dimensions: [44, 9, 26],
        color: '#AF52DE',
        totalCapacityUnits: 60000,
        bayCount: 4,
        bayPlacement: 'DUAL'
      }
    ]
  },

  MEGA_DISTRIBUTION_CENTER: {
    id: 'MEGA_DISTRIBUTION_CENTER',
    name: 'Linear Mega-Distribution Center',
    badge: 'Single Hub • 10 Bays',
    description: 'High-throughput consolidated cross-docking facility with dual-sided rapid trailer turnaround.',
    groundDimensions: [140, 160],
    hasSkybridges: false,
    securityGatePosition: [-24, 0, 62],
    wimScalePosition: [24, 0, 62],
    skybridgeConnections: [],
    buildings: [
      {
        id: 'wh-mega-hub',
        code: 'WH-MEGA-01',
        name: 'Continental Intermodal Super-Terminal',
        city: 'Frankfurt',
        country: 'Germany',
        facilityType: 'CROSS_DOCK_EXPRESS',
        position3D: [0, 0, 10],
        dimensions: [72, 12, 32],
        color: '#0284c7',
        totalCapacityUnits: 250000,
        bayCount: 8,
        bayPlacement: 'DUAL'
      }
    ]
  },

  TWIN_PHARMA_VAULT: {
    id: 'TWIN_PHARMA_VAULT',
    name: 'Twin Pharma Cold-Chain Depots',
    badge: '2 Vaults • Cryogenic',
    description: 'Dedicated biopharmaceutical temperature-controlled logistics complex with cryogenic chambers.',
    groundDimensions: [130, 150],
    hasSkybridges: true,
    securityGatePosition: [-22, 0, 60],
    wimScalePosition: [22, 0, 60],
    skybridgeConnections: [
      ['wh-pharma-alpha', 'wh-pharma-beta']
    ],
    buildings: [
      {
        id: 'wh-pharma-alpha',
        code: 'VAULT-ALPHA',
        name: 'Vaccine & Cryo Storage Facility Alpha',
        city: 'Basel',
        country: 'Switzerland',
        facilityType: 'COLD_CHAIN_VAULT',
        position3D: [-32, 0, 0],
        dimensions: [34, 11, 42],
        color: '#0ea5e9',
        totalCapacityUnits: 110000,
        bayCount: 4,
        bayPlacement: 'FRONT'
      },
      {
        id: 'wh-pharma-beta',
        code: 'VAULT-BETA',
        name: 'High-Density Perishables Vault Beta',
        city: 'Zurich',
        country: 'Switzerland',
        facilityType: 'COLD_CHAIN_VAULT',
        position3D: [32, 0, 0],
        dimensions: [34, 11, 42],
        color: '#10b981',
        totalCapacityUnits: 110000,
        bayCount: 4,
        bayPlacement: 'FRONT'
      }
    ]
  },

  QUAD_REGIONAL_CLUSTER: {
    id: 'QUAD_REGIONAL_CLUSTER',
    name: 'Quad Modular Logistics Park',
    badge: '4 Modular Pods',
    description: 'Decentralized fulfillment grid featuring 4 modular warehouse pods with cross-corridor circulation.',
    groundDimensions: [150, 180],
    hasSkybridges: true,
    securityGatePosition: [-26, 0, 68],
    wimScalePosition: [26, 0, 68],
    skybridgeConnections: [
      ['wh-quad-nw', 'wh-quad-ne'],
      ['wh-quad-sw', 'wh-quad-se'],
      ['wh-quad-nw', 'wh-quad-sw'],
      ['wh-quad-ne', 'wh-quad-se']
    ],
    buildings: [
      {
        id: 'wh-quad-nw',
        code: 'POD-NW',
        name: 'Automated E-Commerce Pod NW',
        city: 'Amsterdam',
        country: 'Netherlands',
        facilityType: 'BULK_RECEIVING',
        position3D: [-36, 0, -22],
        dimensions: [26, 10, 30],
        color: '#6366f1',
        totalCapacityUnits: 65000,
        bayCount: 3,
        bayPlacement: 'FRONT'
      },
      {
        id: 'wh-quad-ne',
        code: 'POD-NE',
        name: 'Express Parcels Sorting Pod NE',
        city: 'Rotterdam',
        country: 'Netherlands',
        facilityType: 'CROSS_DOCK_EXPRESS',
        position3D: [36, 0, -22],
        dimensions: [26, 10, 30],
        color: '#ec4899',
        totalCapacityUnits: 65000,
        bayCount: 3,
        bayPlacement: 'FRONT'
      },
      {
        id: 'wh-quad-sw',
        code: 'POD-SW',
        name: 'High-Value Electronics Vault SW',
        city: 'Utrecht',
        country: 'Netherlands',
        facilityType: 'COLD_CHAIN_VAULT',
        position3D: [-36, 0, 32],
        dimensions: [26, 10, 30],
        color: '#14b8a6',
        totalCapacityUnits: 65000,
        bayCount: 3,
        bayPlacement: 'FRONT'
      },
      {
        id: 'wh-quad-se',
        code: 'POD-SE',
        name: 'Fulfillment & Return Center SE',
        city: 'Eindhoven',
        country: 'Netherlands',
        facilityType: 'BULK_RECEIVING',
        position3D: [36, 0, 32],
        dimensions: [26, 10, 30],
        color: '#f59e0b',
        totalCapacityUnits: 65000,
        bayCount: 3,
        bayPlacement: 'FRONT'
      }
    ]
  }
};
