'use client';

import React, { useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text, Billboard } from '@react-three/drei';
import { Truck } from '../../types/transport';
import { getTransientTruckTransform } from '../../types/transientFleet';
import { useFleetStore } from '../../stores/useFleetStore';

interface IndividualWheelProps {
  position: [number, number, number];
  isDriving: boolean;
  speedKmh: number;
}

const IndividualWheel: React.FC<IndividualWheelProps> = ({ position, isDriving, speedKmh }) => {
  const wheelSpinGroupRef = useRef<THREE.Group>(null);

  // Wheel physics: radius r = 0.55m
  // Angular velocity omega = v / r = (speedKmh * 1000 / 3600) / 0.55 rad/s
  // Multiplied by simulation visual scale factor (2.2) to match ground displacement
  useFrame((_, delta) => {
    if (isDriving && wheelSpinGroupRef.current && speedKmh > 0) {
      const v_mps = (speedKmh * 1000) / 3600;
      const omega = (v_mps / 0.55) * 0.22; // Physical rotation matching ground traversal
      wheelSpinGroupRef.current.rotation.x += delta * omega;
    }
  });

  return (
    <group position={position}>
      <group ref={wheelSpinGroupRef}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.55, 0.55, 0.45, 24]} />
          <meshStandardMaterial color="#0b0f19" roughness={0.8} metalness={0.2} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.32, 0.32, 0.47, 16]} />
          <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.08, 0.48, 0.49]} />
          <meshStandardMaterial color="#94a3b8" />
        </mesh>
      </group>
    </group>
  );
};

interface Truck3DProps {
  truck: Truck;
}

export const Truck3D: React.FC<Truck3DProps> = ({ truck }) => {
  const [hovered, setHovered] = useState(false);
  const selectedEntity = useFleetStore((s) => s.selectedEntity);
  const selectEntity = useFleetStore((s) => s.selectEntity);
  const setCameraTarget = useFleetStore((s) => s.setCameraTarget);
  const packages = useFleetStore((s) => s.packages);
  const trailerPackages = useMemo(
    () =>
      packages.filter(
        (p) =>
          p.truckId === truck.id &&
          (p.status === 'ON_INBOUND_TRUCK' || p.status === 'AT_SECURITY_GATE' || p.status === 'ON_OUTBOUND_TRUCK')
      ),
    [packages, truck.id]
  );

  const isSelected = selectedEntity?.type === 'TRUCK' && selectedEntity.id === truck.id;
  const isDriving = truck.status === 'IN_TRANSIT';
  const isStoppedOrBraking = truck.status === 'LOADING' || truck.status === 'UNLOADING' || truck.status === 'WAITING_FOR_BAY';
  const isInbound = truck.operationType === 'INBOUND_REPLENISHMENT';

  const groupRef = useRef<THREE.Group>(null);
  const trailerGroupRef = useRef<THREE.Group>(null);
  const trailerWorldYawRef = useRef<number>(truck.rotation3D[1]);
  const blinkerLightRef = useRef<THREE.PointLight>(null);
  const elapsedRef = useRef(0);

  const leftTarget = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(-0.8, 0, 24);
    return obj;
  }, []);

  const rightTarget = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(0.8, 0, 24);
    return obj;
  }, []);

  useFrame((_, delta) => {
    elapsedRef.current += delta;

    if (groupRef.current) {
      const transient = getTransientTruckTransform(truck.id);
      const px = transient ? transient.x : truck.position3D[0];
      const py = transient ? transient.y : truck.position3D[1];
      const pz = transient ? transient.z : truck.position3D[2];
      const rotY = transient ? transient.rotY : truck.rotation3D[1];

      groupRef.current.position.set(
        px,
        isDriving ? py + Math.sin(elapsedRef.current * 8) * 0.015 : py,
        pz
      );
      groupRef.current.rotation.y = rotY;

      // True kinematic trailer hitch physics: d(theta)/dt = (v / L) * sin(tractorYaw - trailerYaw)
      if (trailerGroupRef.current) {
        if (transient?.trailerRotY !== undefined) {
          trailerWorldYawRef.current = transient.trailerRotY;
        } else {
          const currentSpeed = transient ? transient.speedKmh : truck.telemetry.speedKmh;
          if (isDriving && currentSpeed > 0.5) {
            const vWorld = ((currentSpeed * 1000) / 3600) * 0.22; // matches worldSpeed
            const trailerWheelbase = 4.2; // crisp trailer straightening after corners
            let diff = rotY - trailerWorldYawRef.current;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;

            trailerWorldYawRef.current += (vWorld / trailerWheelbase) * Math.sin(diff) * delta;
          } else if (truck.status === 'LOADING' || truck.status === 'UNLOADING') {
            // Ensure trailer is 100% straight when docked at a bay
            let diff = rotY - trailerWorldYawRef.current;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;
            trailerWorldYawRef.current += diff * Math.min(1, delta * 5);
          }
        }

        let localTrailerAngle = trailerWorldYawRef.current - rotY;
        while (localTrailerAngle < -Math.PI) localTrailerAngle += Math.PI * 2;
        while (localTrailerAngle > Math.PI) localTrailerAngle -= Math.PI * 2;
        // Clamp to realistic +/- 48 deg articulation
        localTrailerAngle = Math.max(-0.84, Math.min(0.84, localTrailerAngle));
        trailerGroupRef.current.rotation.y = localTrailerAngle;
      }
    }

    if (blinkerLightRef.current) {
      if (isStoppedOrBraking) {
        const flash = Math.sin(elapsedRef.current * 6) > 0;
        blinkerLightRef.current.intensity = flash ? 3.0 : 0.0;
      } else {
        blinkerLightRef.current.intensity = 0.0;
      }
    }
  });

  const handleClick = (e: any) => {
    e.stopPropagation();
    selectEntity({ type: 'TRUCK', id: truck.id });
    setCameraTarget([truck.position3D[0], truck.position3D[1] + 2, truck.position3D[2]]);
  };

  const getStatusColor = () => {
    switch (truck.status) {
      case 'IN_TRANSIT':
        return isInbound ? '#007AFF' : '#34C759';
      case 'WAITING_FOR_BAY':
        return '#FF9500';
      case 'LOADING':
      case 'UNLOADING':
        return isInbound ? '#007AFF' : '#AF52DE';
      default:
        return '#8E8E93';
    }
  };

  const wheelAxleZ = [2.2, 5.2];

  return (
    <group
      ref={groupRef}
      position={truck.position3D}
      rotation={truck.rotation3D}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* ARTICULATED SEMI-TRAILER (Pivots around fifth-wheel hitch at z = 2.0) */}
      <group ref={trailerGroupRef} position={[0, 0, 2.0]}>
        {/* Semi-Trailer Cargo Container (becomes cutaway X-ray when doors are open) */}
        <mesh position={[0, 2.55, -4.0]} castShadow receiveShadow>
          <boxGeometry args={[2.55, 2.9, 13.6]} />
          <meshStandardMaterial
            color={isSelected ? '#38bdf8' : hovered ? '#475569' : '#1e293b'}
            roughness={0.3}
            metalness={0.6}
            transparent={isStoppedOrBraking && truck.status !== 'WAITING_FOR_BAY'}
            opacity={isStoppedOrBraking && truck.status !== 'WAITING_FOR_BAY' ? 0.25 : 1.0}
          />
        </mesh>

        {/* Visible Trackable Packages inside the Semi-Trailer when Doors Open */}
        {isStoppedOrBraking && truck.status !== 'WAITING_FOR_BAY' && (
          <group position={[0, 1.35, -4.0]}>
            {trailerPackages.map((pkg, pi) => {
              const row = Math.floor(pi / 2);
              const col = pi % 2 === 0 ? -0.55 : 0.55;
              const pz = 3.5 - row * 1.8;
              const isPkgSelected = selectedEntity?.type === 'PACKAGE' && selectedEntity.id === pkg.id;
              return (
                <mesh
                  key={pkg.id}
                  position={[col, 0.35, pz]}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectEntity({ type: 'PACKAGE', id: pkg.id });
                  }}
                >
                  <boxGeometry args={[0.9, 0.7, 1.2]} />
                  <meshStandardMaterial
                    color={isPkgSelected ? '#ffffff' : pkg.color}
                    emissive={isPkgSelected ? '#38bdf8' : '#000000'}
                    emissiveIntensity={isPkgSelected ? 0.6 : 0}
                    roughness={0.5}
                  />
                </mesh>
              );
            })}
          </group>
        )}

        {/* Trailer Inbound vs Outbound Side Decal Strip */}
        <mesh position={[-1.285, 2.55, -4.0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[12.8, 0.45]} />
          <meshBasicMaterial color={isInbound ? '#007AFF' : '#34C759'} />
        </mesh>
        <mesh position={[1.285, 2.55, -4.0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[12.8, 0.45]} />
          <meshBasicMaterial color={isInbound ? '#007AFF' : '#34C759'} />
        </mesh>

        {/* Trailer 3 Rear Axles & Wheels */}
        {[-8.8, -7.2, -5.6].map((z, idx) => (
          <React.Fragment key={`trailer-axle-${idx}`}>
            <mesh position={[0, 0.55, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.08, 0.08, 2.5, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} />
            </mesh>
            <IndividualWheel position={[-1.25, 0.55, z]} isDriving={isDriving} speedKmh={truck.telemetry.speedKmh} />
            <IndividualWheel position={[1.25, 0.55, z]} isDriving={isDriving} speedKmh={truck.telemetry.speedKmh} />
          </React.Fragment>
        ))}

        {/* Hinged Left & Right Rear Barn Doors (Swing open +/-120 deg when LOADING/UNLOADING) */}
        <group position={[-1.27, 2.55, -10.8]} rotation={[0, isStoppedOrBraking && truck.status !== 'WAITING_FOR_BAY' ? -2.1 : 0, 0]}>
          <mesh position={[0.635, 0, 0]}>
            <boxGeometry args={[1.27, 2.85, 0.08]} />
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.6} />
          </mesh>
        </group>
        <group position={[1.27, 2.55, -10.8]} rotation={[0, isStoppedOrBraking && truck.status !== 'WAITING_FOR_BAY' ? 2.1 : 0, 0]}>
          <mesh position={[-0.635, 0, 0]}>
            <boxGeometry args={[1.27, 2.85, 0.08]} />
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.6} />
          </mesh>
        </group>

        {/* Left & Right Stop Light Assemblies (Mounted on rear of semi-trailer) */}
        <mesh position={[-1.0, 1.35, -10.81]}>
          <boxGeometry args={[0.35, 0.35, 0.1]} />
          <meshStandardMaterial
            color="#FF3B30"
            emissive="#FF3B30"
            emissiveIntensity={isStoppedOrBraking ? 6.5 : 1.8}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[1.0, 1.35, -10.81]}>
          <boxGeometry args={[0.35, 0.35, 0.1]} />
          <meshStandardMaterial
            color="#FF3B30"
            emissive="#FF3B30"
            emissiveIntensity={isStoppedOrBraking ? 6.5 : 1.8}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Modern Cabin (2.5m wide x 2.8m tall x 2.6m long) */}
      <mesh position={[0, 2.1, 4.9]} castShadow>
        <boxGeometry args={[2.5, 2.8, 2.6]} />
        <meshStandardMaterial
          color={truck.color}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>

      {/* Cabin Windshield */}
      <mesh position={[0, 2.55, 6.0]} rotation={[-0.18, 0, 0]}>
        <boxGeometry args={[2.3, 1.2, 0.4]} />
        <meshPhysicalMaterial
          color="#94a3b8"
          transmission={0.9}
          roughness={0.05}
          thickness={0.5}
          transparent
          opacity={0.75}
        />
      </mesh>

      {/* Headlights */}
      <mesh position={[-0.8, 1.1, 4.5]}>
        <boxGeometry args={[0.4, 0.25, 0.1]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={isDriving ? 3.5 : 1.5}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0.8, 1.1, 4.5]}>
        <boxGeometry args={[0.4, 0.25, 0.1]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={isDriving ? 3.5 : 1.5}
          toneMapped={false}
        />
      </mesh>

      {isSelected && (
        <>
          <primitive object={leftTarget} />
          <primitive object={rightTarget} />

          <spotLight
            position={[-0.8, 1.1, 4.55]}
            target={leftTarget}
            angle={0.45}
            penumbra={0.5}
            intensity={isDriving ? 8.0 : 3.0}
            color="#f8fafc"
            distance={32}
            decay={1.8}
            castShadow
          />
          <spotLight
            position={[0.8, 1.1, 4.55]}
            target={rightTarget}
            angle={0.45}
            penumbra={0.5}
            intensity={isDriving ? 8.0 : 3.0}
            color="#f8fafc"
            distance={32}
            decay={1.8}
            castShadow
          />

          {/* Hazard Warning Blinkers */}
          <pointLight
            ref={blinkerLightRef}
            position={[0, 3.2, 3.4]}
            color="#FF9500"
            distance={14}
            intensity={0}
          />
        </>
      )}

      {/* Wheel Axles & Rotating Wheels */}
      {wheelAxleZ.map((z, idx) => (
        <mesh key={`axle-${idx}`} position={[0, 0.55, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 2.6, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
      ))}

      {wheelAxleZ.map((z, idx) => (
        <React.Fragment key={`wheels-${idx}`}>
          <IndividualWheel position={[-1.3, 0.55, z]} isDriving={isDriving} speedKmh={truck.telemetry.speedKmh} />
          <IndividualWheel position={[1.3, 0.55, z]} isDriving={isDriving} speedKmh={truck.telemetry.speedKmh} />
        </React.Fragment>
      ))}

      {/* Selection Halo */}
      {isSelected && (
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.8, 4.2, 32]} />
          <meshBasicMaterial color="#007AFF" side={THREE.DoubleSide} transparent opacity={0.8} />
        </mesh>
      )}

      {/* Floating Billboard Telemetry HUD with Inbound/Outbound Status */}
      <Billboard position={[0, 6.2, 0]}>
        <Text
          fontSize={0.9}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.08}
          outlineColor="#0b0f19"
        >
          {truck.plateNumber}
        </Text>
        <Text
          position={[0, -0.7, 0]}
          fontSize={0.65}
          color={getStatusColor()}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.06}
          outlineColor="#0b0f19"
        >
          {isInbound ? '⬇ INBOUND (Stocking)' : '⬆ OUTBOUND (Fulfillment)'}
        </Text>
        <Text
          position={[0, -1.35, 0]}
          fontSize={0.52}
          color="#94a3b8"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.04}
          outlineColor="#0b0f19"
        >
          {truck.status.replace(/_/g, ' ')} • {truck.palletUnitsCount} Units Cargo
        </Text>
      </Billboard>
    </group>
  );
};
