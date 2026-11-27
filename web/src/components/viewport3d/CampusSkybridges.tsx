'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Warehouse } from '../../types/transport';
import { useFleetStore } from '../../stores/useFleetStore';

interface CampusSkybridgesProps {
  warehouses: Warehouse[];
}

export const CampusSkybridges: React.FC<CampusSkybridgesProps> = ({ warehouses }) => {
  const activeSitePreset = useFleetStore((s) => s.activeSitePreset);
  if (!activeSitePreset.hasSkybridges || !activeSitePreset.skybridgeConnections?.length) {
    return null;
  }

  // Elevation of the elevated monorail conveyor above highway road traffic
  const bridgeElevation = 9.5;

  // Dynamically calculate spans from activeSitePreset connections
  const spans = activeSitePreset.skybridgeConnections.map(([id1, id2], idx) => {
    const w1 = warehouses.find((w) => w.id === id1) || warehouses[0];
    const w2 = warehouses.find((w) => w.id === id2) || warehouses[1] || warehouses[0];
    if (!w1 || !w2) return null;

    const start: [number, number, number] = [w1.position3D[0], bridgeElevation, w1.position3D[2]];
    const end: [number, number, number] = [w2.position3D[0], bridgeElevation, w2.position3D[2]];
    return { id: `span-${idx}`, start, end };
  }).filter(Boolean) as { id: string; start: [number, number, number]; end: [number, number, number] }[];

  const renderBridgeSpan = (start: [number, number, number], end: [number, number, number], id: string) => {
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const dz = end[2] - start[2];
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const midPoint: [number, number, number] = [
      (start[0] + end[0]) / 2,
      (start[1] + end[1]) / 2,
      (start[2] + end[2]) / 2
    ];

    const angleY = Math.atan2(dx, dz);
    const angleX = -Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));

    return (
      <group key={id} position={midPoint} rotation={[angleX, angleY, 0]}>
        {/* Enclosed Frosted Glass Skybridge Tube */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.0, 2.4, length]} />
          <meshPhysicalMaterial
            color="#0284c7"
            roughness={0.1}
            metalness={0.8}
            transmission={0.65}
            transparent
            opacity={0.65}
            clearcoat={1.0}
          />
        </mesh>

        {/* Structural Steel Framework Ribs */}
        <mesh>
          <boxGeometry args={[3.1, 0.28, length]} />
          <meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.9} />
        </mesh>
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[3.1, 0.18, length]} />
          <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.95} />
        </mesh>

        {/* Interior Illuminated High-Speed Conveyor Belt Track */}
        <mesh position={[0, -0.95, 0]}>
          <boxGeometry args={[1.6, 0.1, length * 0.98]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
      </group>
    );
  };

  return (
    <group>
      {/* Dynamic Elevated Inter-Warehouse Skybridge Tubes */}
      {spans.map((span) => renderBridgeSpan(span.start, span.end, span.id))}

      {/* Structural Support A-Frame Pylons (Ground to Skybridge) */}
      {spans.map((span, pIdx) => {
        const midX = (span.start[0] + span.end[0]) / 2;
        const midZ = (span.start[2] + span.end[2]) / 2;
        return (
          <group key={`pylon-${pIdx}`} position={[midX, bridgeElevation / 2, midZ]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.35, 0.65, bridgeElevation, 12]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0, bridgeElevation / 2 - 0.2, 0]}>
              <boxGeometry args={[3.4, 0.45, 1.4]} />
              <meshStandardMaterial color="#1e293b" metalness={0.9} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
