'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { useFleetStore } from '../../stores/useFleetStore';

interface CampusSecurityAndScaleStationProps {
  onOpenGateModal?: () => void;
  onOpenScaleModal?: () => void;
}

export const CampusSecurityAndScaleStation: React.FC<CampusSecurityAndScaleStationProps> = ({
  onOpenGateModal,
  onOpenScaleModal
}) => {
  const activeSitePreset = useFleetStore((s) => s.activeSitePreset);
  const [gateX, , gateZ] = activeSitePreset.securityGatePosition || [-34, 0, 114];
  const [scaleX, , scaleZ] = activeSitePreset.wimScalePosition || [34, 0, 114];

  const gateTruck = useFleetStore((s) =>
    s.trucks.find((t) => Math.hypot(t.position3D[0] - gateX, t.position3D[2] - gateZ) < 12)
  );
  const scaleTruck = useFleetStore((s) =>
    s.trucks.find((t) => Math.hypot(t.position3D[0] - scaleX, t.position3D[2] - scaleZ) < 10)
  );
  const isGateOccupied = !!gateTruck;
  const scaleWeightKg = scaleTruck ? scaleTruck.tareWeightKg + scaleTruck.cargoWeightKg : null;
  const barrierArmRef = useRef<THREE.Group>(null);

  // Animated Barrier Arm: Opens upward into vertical position when authorized truck passes
  useFrame((_, delta) => {
    if (barrierArmRef.current) {
      // With pivot at the base and arm pointing towards -X (along X: -2.8),
      // a negative rotation around Z (-Math.PI / 2.2) lifts the arm straight UP into open clearance.
      const targetRotation = isGateOccupied ? -Math.PI / 2.2 : 0;
      barrierArmRef.current.rotation.z = THREE.MathUtils.lerp(
        barrierArmRef.current.rotation.z,
        targetRotation,
        delta * 4.0
      );
    }
  });

  return (
    <group>
      {/* 1. NORTH INBOUND SECURITY CHECKPOINT GATEHOUSE */}
      {/* Center of barrier lane is at X: -34, Guardhouse is at X: -29 */}
      <group 
        position={[-29, 0, 114]}
        onClick={(e) => {
          e.stopPropagation();
          onOpenGateModal?.();
        }}
      >
        {/* Security Guardhouse Booth */}
        <mesh position={[0, 2.0, 0]} castShadow>
          <boxGeometry args={[4.2, 3.8, 5.0]} />
          <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.8} />
        </mesh>
        {/* Booth Windows (Observation Deck) */}
        <mesh position={[0, 2.4, 0]}>
          <boxGeometry args={[4.3, 1.4, 5.1]} />
          <meshPhysicalMaterial color="#38bdf8" transmission={0.9} roughness={0.1} transparent opacity={0.6} />
        </mesh>
        {/* High-Clearance Checkpoint Canopy Roof (Elevated to Y: 7.2m so 5.5m lifted barrier has full clearance) */}
        <mesh position={[-5, 7.2, 0]} castShadow>
          <boxGeometry args={[16, 0.5, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} />
        </mesh>
        {/* Clearance Beam Support Pillars (Elevated height 7.0m, outside vehicle lane) */}
        {[-13, 3].map((px, i) => (
          <mesh key={`col-${i}`} position={[px, 3.5, 0]}>
            <cylinderGeometry args={[0.35, 0.35, 7.0, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} />
          </mesh>
        ))}
        {/* Animated Clearance Signboard mounted beneath roof at Y: 7.9m */}
        <Text
          position={[-5, 7.9, 5.1]}
          fontSize={0.68}
          color={isGateOccupied ? '#22c55e' : '#38bdf8'}
          anchorX="center"
          anchorY="middle"
        >
          {gateTruck
            ? `ANPR PASS: ${gateTruck.plateNumber} • ${(gateTruck.tareWeightKg + gateTruck.cargoWeightKg).toLocaleString()} KG`
            : 'SECURITY CHECKPOINT • NORTH GATE'}
        </Text>

        {/* Barrier Housing Pedestal (Stanchion Post) */}
        <mesh position={[-2.2, 0.6, 2.2]}>
          <boxGeometry args={[0.6, 1.2, 0.6]} />
          <meshStandardMaterial color="#334155" metalness={0.8} />
        </mesh>

        {/* Automated Barrier Arm Base & Pivot at Y: 1.15m (Arm length: 5.6m, fully cleared under 7.2m roof) */}
        <group ref={barrierArmRef} position={[-2.2, 1.15, 2.2]}>
          <mesh position={[-2.8, 0, 0]}>
            <boxGeometry args={[5.6, 0.18, 0.18]} />
            <meshBasicMaterial color={isGateOccupied ? '#22c55e' : '#ef4444'} />
          </mesh>
        </group>
      </group>

      {/* 2. SOUTH OUTBOUND AUTOMATED WEIGH-IN-MOTION (WIM) SCALE STATION */}
      {/* Center of scale lane is at X: 34, Scale Control Tower is at X: 29 */}
      <group 
        position={[29, 0, 114]}
        onClick={(e) => {
          e.stopPropagation();
          onOpenScaleModal?.();
        }}
      >
        {/* Dynamic Scale Control Tower */}
        <mesh position={[0, 2.4, 0]} castShadow>
          <boxGeometry args={[4.0, 4.6, 4.4]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.7} />
        </mesh>
        {/* High-Clearance Overhead Gantry */}
        <mesh position={[5, 5.5, 0]} castShadow>
          <boxGeometry args={[16, 0.5, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.8} />
        </mesh>
        {/* Gantry Columns */}
        {[-3, 13].map((gx, gi) => (
          <mesh key={`gantry-col-${gi}`} position={[gx, 2.7, 0]}>
            <cylinderGeometry args={[0.35, 0.35, 5.5, 12]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} />
          </mesh>
        ))}
        {/* Ground Embedded Dynamic Scale Pressure Plates at X: 24 (relative X: 5) */}
        <mesh position={[5, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8.0, 6.0]} />
          <meshStandardMaterial color={scaleWeightKg !== null ? '#0ea5e9' : '#1e293b'} metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Hazard Chevron Stripes along Weighbed */}
        <mesh position={[5, 0.04, 2.9]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8.0, 0.35]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>
        <mesh position={[5, 0.04, -2.9]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8.0, 0.35]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>
        {/* Telemetry LED Overhead Readout Display */}
        <group position={[5, 6.2, 4.1]}>
          <mesh>
            <boxGeometry args={[9.5, 1.2, 0.25]} />
            <meshStandardMaterial color="#0b0f19" />
          </mesh>
          <Text
            position={[0, 0, 0.15]}
            fontSize={0.5}
            color={scaleWeightKg !== null ? '#22c55e' : '#38bdf8'}
            anchorX="center"
            anchorY="middle"
          >
            {scaleWeightKg !== null
              ? `WIM SCALE: ${scaleWeightKg.toLocaleString()} KG • COMPLIANCE PASS`
              : 'WIM HIGHWAY SCALE • READY FOR WEIGH-IN'}
          </Text>
        </group>
      </group>
    </group>
  );
};
