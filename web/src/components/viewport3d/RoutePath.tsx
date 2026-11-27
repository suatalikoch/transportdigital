'use client';

import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { Truck, Warehouse } from '../../types/transport';
import { getRouteWaypoints, getDockingBayWorldPosition, getWarehouseWaitingStagingPosition } from '../../types/navigation';
import { generateProceduralRoadNetwork } from '../../types/proceduralCampus';
import { useFleetStore } from '../../stores/useFleetStore';

interface RoutePathProps {
  truck: Truck;
  warehouses: Warehouse[];
}

export const RoutePath: React.FC<RoutePathProps> = ({ truck, warehouses }) => {
  const pulseSphereRef = useRef<THREE.Mesh>(null);
  const currentRegion = useFleetStore((s) => s.currentRegion);
  const activeSitePreset = useFleetStore((s) => s.activeSitePreset);

  // Compute curved 3D road line directly leading to the assigned docking bay door or staging queue
  const { curve, linePoints } = useMemo(() => {
    const originId = truck.currentWarehouseId || warehouses[0]?.id || 'wh-01';
    const destId = truck.destinationWarehouseId || warehouses[1]?.id || warehouses[0]?.id || 'wh-02';
    const isHeadingToCity = destId === 'city-outside-outbound';
    const destWh = warehouses.find((w) => w.id === destId) || warehouses[0];

    // Procedural waypoints based on current dynamic site preset
    const proceduralNet = generateProceduralRoadNetwork(activeSitePreset);
    const waypoints = proceduralNet[originId]?.[destId] || getRouteWaypoints(originId, destId, currentRegion);

    // Build Catmull-Rom vectors from highway waypoints
    const vectors = waypoints.map((wp) => new THREE.Vector3(wp.x, 0.25, wp.z));

    if (!isHeadingToCity && destWh) {
      // Connect final point specifically to the truck's assigned bay door or staging slot
      if (truck.assignedBayId) {
        const bay = destWh.dockingBays.find((b) => b.id === truck.assignedBayId);
        const bayCoords = getDockingBayWorldPosition(destWh, bay ? bay.bayNumber : 1);
        vectors.push(new THREE.Vector3(bayCoords[0], 0.25, bayCoords[2]));
      } else if (truck.status === 'WAITING_FOR_BAY') {
        const stagingCoords = getWarehouseWaitingStagingPosition(destWh, truck.queuePosition || 1);
        vectors.push(new THREE.Vector3(stagingCoords[0], 0.25, stagingCoords[2]));
      } else {
        const freeBay = destWh.dockingBays.find((b) => !b.isOccupied);
        const targetBayPos = getDockingBayWorldPosition(destWh, freeBay ? freeBay.bayNumber : 1);
        vectors.push(new THREE.Vector3(targetBayPos[0], 0.25, targetBayPos[2]));
      }
    }

    if (vectors.length < 2) {
      vectors.push(new THREE.Vector3(...truck.position3D));
    }

    const spline = new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.2);
    const sampled = spline.getPoints(50);

    return { 
      curve: spline, 
      linePoints: sampled.map((p) => [p.x, p.y, p.z] as [number, number, number]) 
    };
  }, [truck.currentWarehouseId, truck.destinationWarehouseId, truck.assignedBayId, truck.status, truck.queuePosition, warehouses, truck.position3D, currentRegion]);

  const elapsedRef = useRef(0);
  useFrame((_, delta) => {
    elapsedRef.current += delta;
    if (pulseSphereRef.current && curve) {
      // Safe parsing of numeric offset from truck id
      const matches = truck.id.match(/\d+/g);
      const numericId = matches ? parseInt(matches[matches.length - 1], 10) : 1;
      const safeNumeric = Number.isNaN(numericId) ? 1 : numericId;
      const offset = (safeNumeric % 10) * 0.1;
      const t = Math.max(0, Math.min(1, (elapsedRef.current * 0.2 + offset) % 1));
      const pt = curve.getPointAt(t);
      if (pt) {
        pulseSphereRef.current.position.copy(pt);
        pulseSphereRef.current.position.y = 0.45;
      }
    }
  });

  const speed = truck.telemetry.speedKmh;
  const trafficColor = truck.status === 'WAITING_FOR_BAY'
    ? '#FF9500'
    : speed > 70
      ? (truck.operationType === 'INBOUND_REPLENISHMENT' ? '#007AFF' : '#34C759')
      : speed > 20
        ? '#FF9500'
        : '#FF3B30';

  return (
    <group>
      <Line
        points={linePoints}
        color={trafficColor}
        lineWidth={2.8}
        dashed
        dashScale={2.5}
        dashSize={1.4}
        gapSize={0.6}
        transparent
        opacity={0.85}
      />

      <mesh ref={pulseSphereRef}>
        <sphereGeometry args={[0.38, 16, 16]} />
        <meshBasicMaterial color={trafficColor} />
      </mesh>
    </group>
  );
};
