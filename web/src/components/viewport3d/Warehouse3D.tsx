'use client';

import React, { useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text, Billboard } from '@react-three/drei';
import { Warehouse } from '../../types/transport';
import { useFleetStore } from '../../stores/useFleetStore';
import { getDockingBayWorldPosition } from '../../types/navigation';

interface Warehouse3DProps {
  warehouse: Warehouse;
}

export const Warehouse3D: React.FC<Warehouse3DProps> = ({ warehouse }) => {
  const [hovered, setHovered] = useState(false);
  const selectedEntity = useFleetStore((s) => s.selectedEntity);
  const selectEntity = useFleetStore((s) => s.selectEntity);
  const setCameraTarget = useFleetStore((s) => s.setCameraTarget);
  const interiorWarehouseId = useFleetStore((s) => s.interiorWarehouseId);
  const roofExplosionProgress = useFleetStore((s) => s.roofExplosionProgress);
  const waitingTrucksCount = useFleetStore(
    (s) => s.trucks.filter((t) => t.status === 'WAITING_FOR_BAY' && t.destinationWarehouseId === warehouse.id).length
  );
  const hasActiveBayOps = useFleetStore((s) =>
    s.trucks.some((t) => t.currentWarehouseId === warehouse.id && (t.status === 'LOADING' || t.status === 'UNLOADING'))
  );

  const isSelected = selectedEntity?.type === 'WAREHOUSE' && selectedEntity.id === warehouse.id;
  const isThisInterior = interiorWarehouseId === warehouse.id;
  const [w, h, d] = warehouse.dimensions;
  const edgesGeo = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), [w, h, d]);

  const meshRef = useRef<THREE.Group>(null);
  const roofRef = useRef<THREE.Group>(null);

  const elapsedRef = useRef(0);

  // Animated Roof Explosion (Lifting up and sliding back in 3D)
  useFrame((_, delta) => {
    elapsedRef.current += delta;

    if (roofRef.current) {
      if (isThisInterior || isSelected || hasActiveBayOps) {
        roofRef.current.visible = false;
      } else {
        roofRef.current.visible = true;
        roofRef.current.position.y = h + 0.2;
        roofRef.current.position.z = 0;
        roofRef.current.rotation.x = 0;
      }
    }

    if (meshRef.current) {
      meshRef.current.position.y = warehouse.position3D[1];
    }
  });

  const handleClick = (e: any) => {
    e.stopPropagation();
    selectEntity({ type: 'WAREHOUSE', id: warehouse.id });
    setCameraTarget([warehouse.position3D[0], warehouse.position3D[1] + 4, warehouse.position3D[2]]);
  };



  return (
    <group
      ref={meshRef}
      position={warehouse.position3D}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Main Composite Warehouse Structure */}
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={isSelected ? '#0284c7' : hovered ? '#253346' : '#1e293b'}
          roughness={0.4}
          metalness={0.5}
          transparent
          opacity={isThisInterior ? 0.25 : hasActiveBayOps || isSelected ? 0.4 : 0.98}
        />
      </mesh>

      {/* Industrial Clerestory Ribbon Glass Windows (Top Perimeter) */}
      <mesh position={[0, h - 1.2, 0]}>
        <boxGeometry args={[w * 1.002, 1.4, d * 1.002]} />
        <meshStandardMaterial
          color="#38bdf8"
          roughness={0.1}
          metalness={0.9}
          transparent
          opacity={0.45}
        />
      </mesh>

      {/* Animated Exploded-View Roof Assembly */}
      <group ref={roofRef} position={[0, h + 0.2, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[w * 0.98, 0.45, d * 0.98]} />
          <meshStandardMaterial
            color="#334155"
            roughness={0.4}
            metalness={0.6}
            emissive={isSelected ? '#0284c7' : '#0f172a'}
            emissiveIntensity={isSelected ? 0.4 : 0.1}
          />
        </mesh>
        {/* Subtle Architectural Solar / Skylight Panels */}
        <mesh position={[0, 0.26, 0]}>
          <boxGeometry args={[w * 0.88, 0.05, d * 0.88]} />
          <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.8} />
        </mesh>
      </group>

      {/* Modern Wireframe Accent Edges */}
      <lineSegments position={[0, h / 2, 0]} geometry={edgesGeo}>
        <lineBasicMaterial
          color={isSelected ? '#60a5fa' : hovered ? '#38bdf8' : '#ffffff'}
          transparent
          opacity={isSelected ? 0.9 : hovered ? 0.6 : 0.2}
          linewidth={isSelected ? 2 : 1}
        />
      </lineSegments>

      {/* Loading Dock Bay Portals (Supports True Dual-Sided Cross-Docking for Building 3) */}
      {warehouse.dockingBays.map((bay) => {
        // If CROSS_DOCK_EXPRESS, bays 1 & 2 are on Front (+Z, Inbound), bays 3 & 4 are on Back (-Z, Outbound)
        const isCrossDock = warehouse.facilityType === 'CROSS_DOCK_EXPRESS';
        const isBackBay = isCrossDock && bay.bayNumber > 2;
        
        const baysPerSide = isCrossDock ? 2 : warehouse.dockingBays.length;
        const normalizedBayIndex = isCrossDock ? ((bay.bayNumber - 1) % 2) + 1 : bay.bayNumber;

        const baySpacing = w / (baysPerSide + 1);
        const bayX = -w / 2 + baySpacing * normalizedBayIndex;
        const bayZ = isBackBay ? -d / 2 - 0.1 : d / 2 + 0.1;
        const rotY = isBackBay ? Math.PI : 0;

        const isMaintenance = !!bay.isMaintenanceLocked;
        const statusColor = isMaintenance ? '#ef4444' : bay.isOccupied ? '#f97316' : '#10b981';

        return (
          <group key={bay.id} position={[bayX, 1.8, bayZ]} rotation={[0, rotY, 0]}>
            {/* Animated Roll-Up Dock Door (Lifts open when bay is occupied) */}
            <mesh position={[0, bay.isOccupied ? 1.5 : 0, 0]} scale={[1, bay.isOccupied ? 0.15 : 1, 1]}>
              <boxGeometry args={[3.2, 3.6, 0.4]} />
              <meshStandardMaterial
                color={isMaintenance ? '#450a0a' : bay.isOccupied ? '#1e293b' : '#047857'}
                emissive={statusColor}
                emissiveIntensity={isMaintenance ? 0.6 : 0.35}
                roughness={0.4}
              />
            </mesh>

            {/* Industrial Overhead Canopy Hood & Downlight */}
            <mesh position={[0, 2.0, 0.6]}>
              <boxGeometry args={[3.6, 0.25, 1.0]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} />
            </mesh>

            {/* Heavy-Duty Yellow Wheel-Stop Safety Bollards */}
            {[-1.8, 1.8].map((bx, bi) => (
              <mesh key={`bollard-${bi}`} position={[bx, -0.9, 1.4]}>
                <cylinderGeometry args={[0.15, 0.15, 1.8, 8]} />
                <meshStandardMaterial color="#eab308" roughness={0.3} />
              </mesh>
            ))}
            {/* Bay status LED indicator */}
            <mesh position={[0, 2.2, 0.3]}>
              <sphereGeometry args={[0.2, 16, 16]} />
              <meshBasicMaterial color={statusColor} />
            </mesh>
            {/* Bay Number Sign on Front Face */}
            <Text
              position={[0, 2.7, 0.3]}
              fontSize={0.45}
              color={statusColor}
              anchorX="center"
              anchorY="middle"
            >
              {isMaintenance ? `BAY #${bay.bayNumber} [SEALED]` : `BAY #${bay.bayNumber}`}
            </Text>
            {/* Mode Decal: INBOUND UNLOAD vs OUTBOUND LOAD */}
            {isCrossDock && (
              <Text
                position={[0, 3.2, 0.3]}
                fontSize={0.3}
                color={isBackBay ? '#c084fc' : '#38bdf8'}
                anchorX="center"
                anchorY="middle"
              >
                {isBackBay ? 'OUTBOUND FULFILLMENT' : 'INBOUND REPLENISHMENT'}
              </Text>
            )}
          </group>
        );
      })}

      {/* Outdoor Staging Yard Buffer Pad (Positioned cleanly to the side of the warehouse, completely off roads) */}
      <mesh position={[-w / 2 - 9, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10, d * 0.75]} />
        <meshBasicMaterial color="#eab308" transparent opacity={0.14} />
      </mesh>

      {/* 3D Floating Holographic Label - Camera-facing Billboard */}
      {!isThisInterior && (
        <Billboard position={[0, h + 3.0, 0]}>
          <Text
            fontSize={1.6}
            color={isSelected ? '#38bdf8' : '#ffffff'}
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.1}
            outlineColor="#0b0f19"
          >
            {warehouse.code}
          </Text>
          <Text
            position={[0, -1.2, 0]}
            fontSize={0.9}
            color="#94a3b8"
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.06}
            outlineColor="#0b0f19"
          >
            {warehouse.dockingBays.filter(b => !b.isOccupied).length}/{warehouse.dockingBays.length} Bays Free
            {waitingTrucksCount > 0 ? ` • ${waitingTrucksCount} In Queue` : ''}
          </Text>
        </Billboard>
      )}
    </group>
  );
};
