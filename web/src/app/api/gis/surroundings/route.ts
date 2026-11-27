import { NextRequest, NextResponse } from 'next/server';

interface OsmNode {
  type: 'node';
  id: number;
  lat: number;
  lon: number;
}

interface OsmWay {
  type: 'way';
  id: number;
  nodes: number[];
  tags?: Record<string, string>;
}

const osmCache = new Map<string, { data: unknown; expiresAt: number }>();

/**
 * Fetches real-world surrounding buildings and roads from OpenStreetMap Overpass API
 * and projects them into local 3D meter coordinates (x, z) centered on (lat, lon).
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = parseFloat(searchParams.get('lat') || '50.0379'); // Default: Frankfurt Cargo City
  const lon = parseFloat(searchParams.get('lon') || '8.5622');
  const radius = Math.min(800, Math.max(200, parseInt(searchParams.get('radius') || '600', 10)));

  const cacheKey = `${lat.toFixed(4)}:${lon.toFixed(4)}:${radius}`;
  const cached = osmCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.data);
  }

  const query = `
    [out:json][timeout:15];
    (
      way["building"](around:${radius},${lat},${lon});
      way["highway"](around:${radius},${lat},${lon});
    );
    (._;>;);
    out body;
  `;

  try {
    const endpoints = [
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter'
    ];

    let data: { elements?: (OsmNode | OsmWay)[] } | null = null;
    for (const endpoint of endpoints) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'TransportDigitalTwin/1.0'
          },
          body: `data=${encodeURIComponent(query)}`
        });
        if (res.ok) {
          data = await res.json();
          if (data?.elements?.length) break;
        }
      } catch {
        // Try next mirror
      }
    }

    if (!data?.elements?.length) {
      return NextResponse.json(generateFallbackSurroundings(lat, lon));
    }
    const elements: (OsmNode | OsmWay)[] = data.elements || [];

    const nodeMap = new Map<number, { lat: number; lon: number }>();
    for (const el of elements) {
      if (el.type === 'node') {
        nodeMap.set(el.id, { lat: el.lat, lon: el.lon });
      }
    }

    // Equirectangular projection to local meters
    const metersPerLat = 111320;
    const metersPerLon = 111320 * Math.cos((lat * Math.PI) / 180);

    const project = (nLat: number, nLon: number): [number, number] => [
      (nLon - lon) * metersPerLon,
      -(nLat - lat) * metersPerLat
    ];

    const buildings: { id: number; points: [number, number][]; height: number }[] = [];
    const roads: { id: number; points: [number, number][]; highway: string }[] = [];

    for (const el of elements) {
      if (el.type !== 'way' || !el.nodes || el.nodes.length < 2) continue;
      const pts: [number, number][] = [];
      for (const nid of el.nodes) {
        const n = nodeMap.get(nid);
        if (n) pts.push(project(n.lat, n.lon));
      }
      if (pts.length < 2) continue;

      if (el.tags?.building) {
        const levels = parseFloat(el.tags['building:levels'] || '2');
        const height = Number.isNaN(levels) ? 8 : Math.max(4, levels * 3.5);
        buildings.push({ id: el.id, points: pts, height });
      } else if (el.tags?.highway) {
        roads.push({ id: el.id, points: pts, highway: el.tags.highway });
      }
    }

    if (buildings.length === 0 && roads.length === 0) {
      return NextResponse.json(generateFallbackSurroundings(lat, lon));
    }

    const payload = {
      source: 'overpass',
      center: { lat, lon },
      buildings: buildings.slice(0, 180),
      roads: roads.slice(0, 150)
    };

    osmCache.set(cacheKey, { data: payload, expiresAt: Date.now() + 60 * 60 * 1000 });
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(generateFallbackSurroundings(lat, lon));
  }
}

function generateFallbackSurroundings(lat: number, lon: number) {
  const buildings: { id: number; points: [number, number][]; height: number }[] = [];
  const blocks = [
    [-110, -80, 28, 22, 10], [-115, -30, 32, 26, 14], [-110, 30, 26, 30, 9], [-115, 85, 34, 24, 12],
    [110, -80, 30, 24, 12], [115, -25, 28, 32, 16], [110, 35, 32, 22, 11], [115, 85, 26, 28, 10],
    [-60, -95, 36, 20, 11], [0, -95, 40, 22, 13], [60, -95, 34, 20, 10]
  ];
  blocks.forEach(([x, z, w, d, h], i) => {
    buildings.push({
      id: 9000 + i,
      height: h,
      points: [
        [x - w / 2, z - d / 2],
        [x + w / 2, z - d / 2],
        [x + w / 2, z + d / 2],
        [x - w / 2, z + d / 2]
      ]
    });
  });

  const roads = [
    { id: 8001, highway: 'primary', points: [[-160, -68], [160, -68]] as [number, number][] },
    { id: 8002, highway: 'secondary', points: [[-88, -140], [-88, 140]] as [number, number][] },
    { id: 8003, highway: 'secondary', points: [[88, -140], [88, 140]] as [number, number][] }
  ];

  return { center: { lat, lon }, buildings, roads };
}
