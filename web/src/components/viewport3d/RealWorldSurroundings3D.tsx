'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { useFleetStore } from '../../stores/useFleetStore';

const NOOP_RAYCAST = () => null;

/**
 * Renders non-interactive real-world surrounding buildings and roads fetched from OpenStreetMap.
 * Uses a no-op raycast so clicks pass straight through to interactive warehouses and trucks.
 */
export const RealWorldSurroundings3D: React.FC = () => {
  const surroundings = useFleetStore((s) => s.surroundingsData);
  const theme = useFleetStore((s) => s.theme);
  const isLight = theme === 'light';

  const buildingMeshes = useMemo(() => {
    if (!surroundings?.buildings?.length) return [];

    return surroundings.buildings
      .map((b) => {
        if (b.points.length < 3) return null;
        // Skip any OSM building that has a vertex overlapping the central terminal footprint ([-70..70, -52..82])
        const overlapsTerminal = b.points.some(
          ([px, pz]) => Math.abs(px) < 70 && pz > -52 && pz < 82
        );
        if (overlapsTerminal) return null;

        const shape = new THREE.Shape();
        shape.moveTo(b.points[0][0], -b.points[0][1]);
        for (let i = 1; i < b.points.length; i++) {
          shape.lineTo(b.points[i][0], -b.points[i][1]);
        }
        shape.closePath();

        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: b.height,
          bevelEnabled: false
        });
        geometry.rotateX(-Math.PI / 2);
        return { id: b.id, geometry };
      })
      .filter(Boolean) as { id: number; geometry: THREE.BufferGeometry }[];
  }, [surroundings]);

  const roadLines = useMemo(() => {
    if (!surroundings?.roads?.length) return [];
    return surroundings.roads.map((r) => ({
      id: r.id,
      points: r.points.map(([x, z]) => [x, 0.01, z] as [number, number, number])
    }));
  }, [surroundings]);

  if (!surroundings) return null;

  return (
    <group>
      {/* Non-interactive surrounding OSM buildings */}
      {buildingMeshes.map((b) => (
        <mesh key={`osm-bld-${b.id}`} geometry={b.geometry} raycast={NOOP_RAYCAST}>
          <meshStandardMaterial
            color={isLight ? '#cbd5e1' : '#1e293b'}
            transparent
            opacity={isLight ? 0.55 : 0.35}
            roughness={0.85}
          />
        </mesh>
      ))}

      {/* Non-interactive surrounding OSM roads */}
      {roadLines.map((r) => (
        <Line
          key={`osm-road-${r.id}`}
          points={r.points}
          color={isLight ? '#94a3b8' : '#334155'}
          lineWidth={1.5}
          transparent
          opacity={0.45}
        />
      ))}
    </group>
  );
};
