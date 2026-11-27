'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text, Billboard } from '@react-three/drei';
import { Warehouse, Truck, TrackablePackage } from '../../types/transport';
import { getDockingBayWorldPosition } from '../../types/navigation';
import { getRackSlotWorldPosition } from '../../types/packageFactory';
import { useFleetStore } from '../../stores/useFleetStore';

interface YardOperations3DProps {
  warehouses: Warehouse[];
  trucks: Truck[];
}

export const YardOperations3D: React.FC<YardOperations3DProps> = ({ warehouses, trucks }) => {
  const packages = useFleetStore((s) => s.packages);

  // Active loading / unloading bays where humans, electric forklifts, and manual pallet jacks operate
  const activeDockedTrucks = trucks.filter(
    (t) => (t.status === 'LOADING' || t.status === 'UNLOADING') && t.assignedBayId && t.currentWarehouseId
  );

  return (
    <group>
      {activeDockedTrucks.map((truck) => {
        const wh = warehouses.find((w) => w.id === truck.currentWarehouseId);
        if (!wh || !truck.assignedBayId) return null;

        const bay = wh.dockingBays.find((b) => b.id === truck.assignedBayId);
        if (!bay) return null;

        const bayCoords = getDockingBayWorldPosition(wh, bay.bayNumber);
        const activePkg = packages.find((p) => p.id === truck.activeTransferPackageId);

        return (
          <ActiveBayTransferCrew
            key={`bay-ops-${truck.id}`}
            warehouse={wh}
            truck={truck}
            bayCoords={bayCoords}
            isBackBay={wh.facilityType === 'CROSS_DOCK_EXPRESS' && bay.bayNumber > 2}
            activePkg={activePkg}
          />
        );
      })}
    </group>
  );
};

/**
 * Interpolates a 3D point along a multi-segment polyline path for t in [0, 1].
 */
function samplePolyline(points: THREE.Vector3[], t: number): { pos: THREE.Vector3; rotY: number } {
  if (points.length === 0) return { pos: new THREE.Vector3(), rotY: 0 };
  if (points.length === 1) return { pos: points[0].clone(), rotY: 0 };

  const clamped = Math.max(0, Math.min(1, t));
  const segCount = points.length - 1;
  const scaled = clamped * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;

  const p0 = points[idx];
  const p1 = points[idx + 1];
  const pos = new THREE.Vector3().lerpVectors(p0, p1, localT);
  const dx = p1.x - p0.x;
  const dz = p1.z - p0.z;
  const rotY = Math.hypot(dx, dz) > 0.01 ? Math.atan2(dx, dz) : 0;

  return { pos, rotY };
}

function ActiveBayTransferCrew({
  warehouse,
  truck,
  bayCoords,
  isBackBay,
  activePkg
}: {
  warehouse: Warehouse;
  truck: Truck;
  bayCoords: [number, number, number];
  isBackBay: boolean;
  activePkg?: TrackablePackage;
}) {
  const selectEntity = useFleetStore((s) => s.selectEntity);
  const selectedEntity = useFleetStore((s) => s.selectedEntity);

  const forkliftRef = useRef<THREE.Group>(null);
  const manualJackGroupRef = useRef<THREE.Group>(null);
  const humanHelperRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const pkgMeshRef = useRef<THREE.Group>(null);

  const isUnloading = truck.status === 'UNLOADING';
  const progress = truck.transferStepProgress ?? 0;
  const method = activePkg?.handlingMethod || 'ELECTRIC_FORKLIFT';

  // Build path from open trailer -> dock door -> warehouse aisle -> assigned rack slot
  const dirSign = isBackBay ? 1 : -1;
  const trailerPos = new THREE.Vector3(bayCoords[0], 0.5, bayCoords[2] - dirSign * 2.5);
  const dockApronPos = new THREE.Vector3(bayCoords[0], 0.2, bayCoords[2] + dirSign * 4.5);
  const aisleEntryPos = new THREE.Vector3(warehouse.position3D[0] - 4.0, 0.2, warehouse.position3D[2] + dirSign * 4.0);

  const rackWorld = activePkg?.rackZoneId
    ? getRackSlotWorldPosition(warehouse, activePkg.rackZoneId, activePkg.shelfLevel || 1, activePkg.slotIndex || 0)
    : [warehouse.position3D[0], 1.8, warehouse.position3D[2]];
  const rackAislePos = new THREE.Vector3(rackWorld[0], 0.2, rackWorld[2]);
  const rackFinalPos = new THREE.Vector3(rackWorld[0], rackWorld[1], rackWorld[2]);

  const pathPoints = isUnloading
    ? [trailerPos, dockApronPos, aisleEntryPos, rackAislePos, rackFinalPos]
    : [rackFinalPos, rackAislePos, aisleEntryPos, dockApronPos, trailerPos];

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const { pos, rotY } = samplePolyline(pathPoints, progress);

    // 1. Move the active package one-by-one along the path
    if (pkgMeshRef.current && activePkg) {
      pkgMeshRef.current.position.copy(pos);
      pkgMeshRef.current.rotation.y = rotY;
    }

    // 2. Electric Forklift: carries package if ELECTRIC_FORKLIFT, else shuttles on standby at dock
    if (forkliftRef.current) {
      if (activePkg && method === 'ELECTRIC_FORKLIFT') {
        forkliftRef.current.position.set(pos.x, 0, pos.z);
        forkliftRef.current.rotation.y = rotY;
      } else {
        const idleZ = bayCoords[2] + dirSign * (4.0 + Math.sin(t * 1.1) * 1.8);
        forkliftRef.current.position.set(bayCoords[0] - 1.8, 0, idleZ);
        forkliftRef.current.rotation.y = Math.cos(t * 1.1) > 0 ? 0 : Math.PI;
      }
    }

    // 3. Human + Manual Hydraulic Pallet Jack: carries package if MANUAL_PALLET_JACK, else stages nearby
    if (manualJackGroupRef.current) {
      if (activePkg && method === 'MANUAL_PALLET_JACK') {
        manualJackGroupRef.current.position.set(pos.x, 0, pos.z);
        manualJackGroupRef.current.rotation.y = rotY;
      } else {
        const jackZ = bayCoords[2] + dirSign * (5.5 + Math.cos(t * 0.9) * 1.6);
        manualJackGroupRef.current.position.set(bayCoords[0] + 1.8, 0, jackZ);
        manualJackGroupRef.current.rotation.y = Math.sin(t * 0.9) > 0 ? 0 : Math.PI;
      }
    }

    // 4. Walking Human Worker (carries smaller parcel if HUMAN_CARRY, else supervises/scans at dock)
    if (humanHelperRef.current) {
      if (activePkg && method === 'HUMAN_CARRY') {
        humanHelperRef.current.position.set(pos.x, 0, pos.z);
        humanHelperRef.current.rotation.y = rotY;
      } else {
        const walkZ = bayCoords[2] + dirSign * (3.2 + Math.sin(t * 1.5) * 1.2);
        humanHelperRef.current.position.set(bayCoords[0] + 0.9, 0, walkZ);
        humanHelperRef.current.rotation.y = Math.cos(t * 1.5) > 0 ? 0 : Math.PI;
      }
    }

    // Leg swing animation for walking humans
    const stride = Math.sin(t * 7.0) * 0.35;
    if (leftLegRef.current) leftLegRef.current.rotation.x = stride;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -stride;
  });

  const isPkgSelected = activePkg && selectedEntity?.type === 'PACKAGE' && selectedEntity.id === activePkg.id;

  return (
    <group>
      {/* Active Moving Package (One-by-One) */}
      {activePkg && (
        <group
          ref={pkgMeshRef}
          onClick={(e) => {
            e.stopPropagation();
            selectEntity({ type: 'PACKAGE', id: activePkg.id });
          }}
        >
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[0.95, 0.75, 0.95]} />
            <meshStandardMaterial
              color={isPkgSelected ? '#ffffff' : activePkg.color}
              emissive={isPkgSelected ? '#38bdf8' : activePkg.color}
              emissiveIntensity={isPkgSelected ? 0.6 : 0.25}
              roughness={0.4}
            />
          </mesh>
          <Billboard position={[0, 1.85, 0]}>
            <Text
              fontSize={0.38}
              color="#38bdf8"
              anchorX="center"
              anchorY="middle"
              outlineWidth={0.04}
              outlineColor="#0b0f19"
            >
              {activePkg.id} • {activePkg.weightKg} KG
            </Text>
          </Billboard>
        </group>
      )}

      {/* 1. Electric Counterbalance Forklift */}
      <group ref={forkliftRef} position={[bayCoords[0] - 1.8, 0, bayCoords[2] + dirSign * 4.0]}>
        <mesh position={[0, 0.45, -0.3]} castShadow>
          <boxGeometry args={[1.15, 0.7, 1.7]} />
          <meshStandardMaterial color={isUnloading ? '#10b981' : '#f97316'} roughness={0.3} metalness={0.6} />
        </mesh>
        <mesh position={[0, 1.2, -0.4]}>
          <boxGeometry args={[1.05, 0.85, 1.0]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} wireframe />
        </mesh>
        {/* Operator in Forklift */}
        <mesh position={[0, 1.15, -0.35]}>
          <boxGeometry args={[0.42, 0.55, 0.3]} />
          <meshStandardMaterial color="#eab308" />
        </mesh>
        <mesh position={[0, 1.55, -0.35]}>
          <sphereGeometry args={[0.16, 10, 10]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        {/* Fork Mast & Forks */}
        <mesh position={[0, 0.95, 0.65]}>
          <boxGeometry args={[0.8, 1.6, 0.14]} />
          <meshStandardMaterial color="#475569" metalness={0.9} />
        </mesh>
        <mesh position={[-0.25, 0.12, 1.1]}>
          <boxGeometry args={[0.12, 0.06, 0.9]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} />
        </mesh>
        <mesh position={[0.25, 0.12, 1.1]}>
          <boxGeometry args={[0.12, 0.06, 0.9]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} />
        </mesh>
      </group>

      {/* 2. Human Worker Operating a Manual Hydraulic Pallet Jack */}
      <group ref={manualJackGroupRef} position={[bayCoords[0] + 1.8, 0, bayCoords[2] + dirSign * 5.5]}>
        {/* Manual Pallet Jack Forks & Chassis */}
        <mesh position={[-0.22, 0.08, 0.35]}>
          <boxGeometry args={[0.14, 0.08, 1.1]} />
          <meshStandardMaterial color="#eab308" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0.22, 0.08, 0.35]}>
          <boxGeometry args={[0.14, 0.08, 1.1]} />
          <meshStandardMaterial color="#eab308" metalness={0.5} roughness={0.4} />
        </mesh>
        {/* Hydraulic Pump & Tiller Handle */}
        <mesh position={[0, 0.55, -0.25]} rotation={[-0.3, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.06, 0.95, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.8} />
        </mesh>
        {/* Human Operator behind handle */}
        <group position={[0, 0, -0.75]}>
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[0.38, 0.85, 0.24]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          <mesh position={[0, 1.12, 0]}>
            <boxGeometry args={[0.46, 0.6, 0.28]} />
            <meshStandardMaterial color="#f97316" />
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <sphereGeometry args={[0.17, 10, 10]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
        </group>
      </group>

      {/* 3. Walking Human Associate (Hi-Vis Safety Vest & Hard Hat) */}
      <group ref={humanHelperRef} position={[bayCoords[0] + 0.9, 0, bayCoords[2] + dirSign * 3.2]}>
        <mesh ref={leftLegRef} position={[-0.1, 0.42, 0]}>
          <boxGeometry args={[0.16, 0.84, 0.2]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh ref={rightLegRef} position={[0.1, 0.42, 0]}>
          <boxGeometry args={[0.16, 0.84, 0.2]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 1.12, 0]}>
          <boxGeometry args={[0.46, 0.62, 0.28]} />
          <meshStandardMaterial color="#eab308" />
        </mesh>
        <mesh position={[0, 1.62, 0]}>
          <sphereGeometry args={[0.17, 12, 12]} />
          <meshStandardMaterial color="#38bdf8" />
        </mesh>
      </group>
    </group>
  );
}
