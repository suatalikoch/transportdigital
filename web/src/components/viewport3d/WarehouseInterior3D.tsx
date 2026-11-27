'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text, Billboard } from '@react-three/drei';
import { Warehouse } from '../../types/transport';
import { useFleetStore } from '../../stores/useFleetStore';

interface WarehouseInterior3DProps {
  warehouse: Warehouse;
}

// Forklift sub-component cruising inside warehouse pathways
const WarehouseForklift: React.FC<{ initialPos: [number, number, number] }> = ({ initialPos }) => {
  const forkliftRef = useRef<THREE.Group>(null);

  const elapsedRef = useRef(0);
  useFrame((_, delta) => {
    elapsedRef.current += delta;
    if (forkliftRef.current) {
      forkliftRef.current.position.z = initialPos[2] + Math.sin(elapsedRef.current * 0.8) * 6;
    }
  });

  return (
    <group ref={forkliftRef} position={initialPos}>
      {/* Body */}
      <mesh position={[0, 0.4, 0]} castShadow>
        <boxGeometry args={[1.2, 0.8, 1.8]} />
        <meshStandardMaterial color="#FF9500" roughness={0.3} metalness={0.7} />
      </mesh>
      {/* Cabin Cage */}
      <mesh position={[0, 1.1, -0.2]}>
        <boxGeometry args={[1.1, 0.8, 1.0]} />
        <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.9} wireframe />
      </mesh>
      {/* Fork Mast */}
      <mesh position={[0, 1.0, 1.0]}>
        <boxGeometry args={[0.8, 1.8, 0.1]} />
        <meshStandardMaterial color="#334155" metalness={0.8} />
      </mesh>
      {/* Pallet on forks */}
      <mesh position={[0, 0.3, 1.4]} castShadow>
        <boxGeometry args={[1.0, 0.15, 0.8]} />
        <meshStandardMaterial color="#d97706" roughness={0.9} />
      </mesh>
      {/* Cargo box on pallet */}
      <mesh position={[0, 0.65, 1.4]} castShadow>
        <boxGeometry args={[0.8, 0.5, 0.7]} />
        <meshStandardMaterial color="#0284c7" roughness={0.4} />
      </mesh>
    </group>
  );
};

export const WarehouseInterior3D: React.FC<WarehouseInterior3DProps> = ({ warehouse }) => {
  const [w, h, d] = warehouse.dimensions;
  const selectedRackZone = useFleetStore((s) => s.selectedRackZone);
  const selectRackZone = useFleetStore((s) => s.selectRackZone);
  const selectedEntity = useFleetStore((s) => s.selectedEntity);
  const selectEntity = useFleetStore((s) => s.selectEntity);
  const packages = useFleetStore((s) => s.packages);
  const storedPackages = useMemo(
    () => packages.filter((p) => p.warehouseId === warehouse.id && p.status === 'STORED_IN_RACK'),
    [packages, warehouse.id]
  );
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);

  return (
    <group position={warehouse.position3D}>
      {/* Polished Epoxy Floor with Apple Ambient Reflection */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[w * 1.8, 0.05, d * 1.8]} />
        <meshPhysicalMaterial
          color="#0d1424"
          roughness={0.15}
          metalness={0.6}
          clearcoat={1.0}
          clearcoatRoughness={0.1}
        />
      </mesh>

      {/* Safety Floor Markings / Pathways */}
      {[-4, 4].map((offset, i) => (
        <mesh key={`path-${i}`} position={[offset, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.2, d * 1.6]} />
          <meshBasicMaterial color="#eab308" transparent opacity={0.35} />
        </mesh>
      ))}

      {/* Overhead High-Bay Industrial Lights */}
      {[-8, 0, 8].map((x, xi) => (
        [-10, 0, 10].map((z, zi) => (
          <group key={`light-${xi}-${zi}`} position={[x, h * 1.4, z]}>
            <mesh>
              <cylinderGeometry args={[0.6, 0.6, 0.2, 16]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        ))
      ))}

      {/* Heavy-Duty Storage Racking Matrix with Clickable Zones */}
      {[-10, 0, 10].map((rowX, rIdx) => {
        const rowLetter = String.fromCharCode(65 + rIdx); // A, B, C
        return (
          <group key={`row-${rIdx}`} position={[rowX, 0, 0]}>
            {[-12, -4, 4, 12].map((rackZ, kIdx) => {
              const zoneId = `Zone-${rowLetter}${kIdx + 1}`;
              const isZoneSelected = selectedRackZone === zoneId;
              const isZoneHovered = hoveredZone === zoneId;

              return (
                <group 
                  key={`rack-${kIdx}`} 
                  position={[0, 0, rackZ]}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectRackZone(zoneId);
                  }}
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    setHoveredZone(zoneId);
                  }}
                  onPointerOut={() => setHoveredZone(null)}
                >
                  {/* Vertical Upright Beams */}
                  {[-1.5, 1.5].map((bx, bi) => (
                    [-1.8, 1.8].map((bz, bzi) => (
                      <mesh key={`upright-${bi}-${bzi}`} position={[bx, (h * 1.2) / 2, bz]}>
                        <boxGeometry args={[0.15, h * 1.2, 0.15]} />
                        <meshStandardMaterial 
                          color={isZoneSelected ? '#007AFF' : '#0284c7'} 
                          metalness={0.7} 
                          roughness={0.3} 
                        />
                      </mesh>
                    ))
                  ))}

                  {/* Shelf Horizontal Beams & Pallets */}
                  {[1.8, 4.2, 6.6].map((shelfY, sIdx) => (
                    <group key={`shelf-${sIdx}`} position={[0, shelfY, 0]}>
                      <mesh>
                        <boxGeometry args={[3.2, 0.15, 3.8]} />
                        <meshStandardMaterial 
                          color={isZoneSelected ? '#38bdf8' : '#f97316'} 
                          roughness={0.4} 
                          metalness={0.6} 
                        />
                      </mesh>

                      {/* Trackable Packages Stored on Shelf */}
                      {[-0.8, 0.8].map((px, pi) => (
                        [-0.9, 0.9].map((pz, pzi) => {
                          const slotIdx = pi * 2 + pzi;
                          const rackPkg = storedPackages.find(
                            (p) =>
                              p.rackZoneId === zoneId &&
                              (p.shelfLevel || 1) === sIdx + 1 &&
                              (p.slotIndex ?? 0) === slotIdx
                          );
                          if (!rackPkg) return null;
                          const isPkgSel =
                            selectedEntity?.type === 'PACKAGE' && selectedEntity.id === rackPkg.id;
                          return (
                            <mesh
                              key={rackPkg.id}
                              position={[px, 0.65, pz]}
                              castShadow
                              onClick={(e) => {
                                e.stopPropagation();
                                selectEntity({ type: 'PACKAGE', id: rackPkg.id });
                              }}
                            >
                              <boxGeometry args={[1.2, 1.1, 1.4]} />
                              <meshStandardMaterial
                                color={isPkgSel ? '#ffffff' : rackPkg.color}
                                roughness={0.45}
                                metalness={0.15}
                                emissive={isPkgSel ? '#38bdf8' : isZoneSelected ? '#007AFF' : '#000000'}
                                emissiveIntensity={isPkgSel ? 0.6 : isZoneSelected ? 0.3 : 0}
                              />
                            </mesh>
                          );
                        })
                      ))}
                    </group>
                  ))}

                  {/* Rack Zone Identification Tag */}
                  <Billboard position={[0, h * 1.25, 0]}>
                    <Text
                      fontSize={0.7}
                      color={isZoneSelected ? '#38bdf8' : isZoneHovered ? '#ffffff' : '#94a3b8'}
                      anchorX="center"
                      anchorY="middle"
                      outlineWidth={0.06}
                      outlineColor="#0b0f19"
                    >
                      {zoneId}
                    </Text>
                  </Billboard>
                </group>
              );
            })}
          </group>
        );
      })}

      {/* Automated Forklifts Operating in Aisles */}
      <WarehouseForklift initialPos={[-5, 0, -8]} />
      <WarehouseForklift initialPos={[5, 0, 4]} />

      {/* Interior Floating Control Billboard */}
      <Billboard position={[0, h * 1.6, 0]}>
        <Text
          fontSize={1.4}
          color="#38bdf8"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.08}
          outlineColor="#0b0f19"
        >
          {warehouse.name} [INTERIOR DIGITAL TWIN]
        </Text>
        <Text
          position={[0, -1.0, 0]}
          fontSize={0.9}
          color="#94a3b8"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.06}
          outlineColor="#0b0f19"
        >
          Click any rack zone to inspect inventory & SKU allocation
        </Text>
      </Billboard>
    </group>
  );
};
