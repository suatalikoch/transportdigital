'use client';

import React from 'react';
import { Line } from '@react-three/drei';
import { useFleetStore } from '../../stores/useFleetStore';

interface RoadSegment {
  x: number;
  z: number;
  w: number;
  d: number;
  centerLine: [number, number, number][];
}

export const HighwayRoadNetwork: React.FC = () => {
  const theme = useFleetStore((s) => s.theme);
  const activeSitePreset = useFleetStore((s) => s.activeSitePreset);
  const isLight = theme === 'light';

  const [groundW, groundD] = activeSitePreset.groundDimensions || [145, 175];
  const asphaltColor = isLight ? '#cbd5e1' : '#161f33';
  const laneMarkerColor = isLight ? '#0284c7' : '#38bdf8';

  // Clean orthogonal 2-way 12m-wide industrial road corridors with full 22m bay aprons
  const segments: RoadSegment[] = [
    // 1. Main East-West Distribution Boulevard (z = 16, clear of North Hub aprons)
    {
      x: 0,
      z: 16,
      w: 160,
      d: 12,
      centerLine: [[-80, 0.03, 16], [80, 0.03, 16]]
    },
    // 2. West Inbound Avenue (x = -34, City -> North Gatehouse -> Boulevard)
    {
      x: -34,
      z: 80,
      w: 12,
      d: 128,
      centerLine: [[-34, 0.03, 16], [-34, 0.03, 144]]
    },
    // 3. East Outbound Avenue (x = +34, Boulevard -> WIM Scale -> City)
    {
      x: 34,
      z: 80,
      w: 12,
      d: 128,
      centerLine: [[34, 0.03, 16], [34, 0.03, 144]]
    },
    // 4. South Apron Connector (z = 96, clear of WH-03 front bays)
    {
      x: 0,
      z: 96,
      w: 80,
      d: 12,
      centerLine: [[-34, 0.03, 96], [34, 0.03, 96]]
    }
  ];

  return (
    <group>
      {/* Seamless Terminal Site Concrete Foundation Bed */}
      <mesh position={[0, 0.005, 30]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[groundW, groundD]} />
        <meshStandardMaterial color={isLight ? '#e2e8f0' : '#0f172a'} roughness={0.9} metalness={0.1} />
      </mesh>

      {/* Orthogonal 2-Way Asphalt Road Corridors */}
      {segments.map((seg, idx) => (
        <group key={`road-seg-${idx}`}>
          <mesh position={[seg.x, 0.015 + idx * 0.002, seg.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[seg.w, seg.d]} />
            <meshStandardMaterial color={asphaltColor} roughness={0.85} metalness={0.15} />
          </mesh>
          <Line
            points={seg.centerLine}
            color={laneMarkerColor}
            lineWidth={1.6}
            dashed
            dashScale={1}
            dashSize={2.2}
            gapSize={1.8}
            transparent
            opacity={0.7}
          />
        </group>
      ))}

      {/* Highway City Gateway Border Bar */}
      <mesh position={[0, 0.02, 110]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[68, 2.0]} />
        <meshBasicMaterial color={isLight ? '#64748b' : '#334155'} />
      </mesh>
    </group>
  );
};
