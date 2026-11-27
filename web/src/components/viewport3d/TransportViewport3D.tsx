'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Environment } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useFleetStore } from '../../stores/useFleetStore';
import { Warehouse3D } from './Warehouse3D';
import { WarehouseInterior3D } from './WarehouseInterior3D';
import { Truck3D } from './Truck3D';
import { RoutePath } from './RoutePath';
import { HighwayRoadNetwork } from './HighwayRoadNetwork';
import { CampusSecurityAndScaleStation } from './CampusSecurityAndScaleStation';
import { YardOperations3D } from './YardOperations3D';
import { RealWorldSurroundings3D } from './RealWorldSurroundings3D';
import { ViewportContextMenu, ContextMenuState } from '../ui/ViewportContextMenu';
import { GateInspectionModal } from '../ui/GateInspectionModal';

// Filter out upstream Three.js r183 deprecation noise from React-Three-Fiber internal state
if (typeof window !== 'undefined') {
  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    if (typeof args[0] === 'string' && args[0].includes('THREE.Clock: This module has been deprecated')) {
      return;
    }
    originalWarn(...args);
  };
}

// Seamless, non-fighting camera rig that synchronizes with OrbitControls
function FluidCameraRig({ controlsRef }: { controlsRef: React.RefObject<OrbitControlsImpl | null> }) {
  const cameraTarget = useFleetStore((s) => s.cameraTarget);
  const cameraPreset = useFleetStore((s) => s.cameraPreset);
  const interiorWarehouseId = useFleetStore((s) => s.interiorWarehouseId);
  const selectedEntity = useFleetStore((s) => s.selectedEntity);
  const trucks = useFleetStore((s) => s.trucks);
  const tickSimulation = useFleetStore((s) => s.tickSimulation);

  const prevTargetRef = useRef<[number, number, number]>(cameraTarget);
  const prevPresetRef = useRef(cameraPreset);
  const isTransitioningRef = useRef(false);
  const transitionProgressRef = useRef(1);
  const scratchTargetVec = useRef(new THREE.Vector3());
  const scratchCamVec = useRef(new THREE.Vector3());

  // Trigger smooth transition when target OR camera preset changes
  useEffect(() => {
    const targetChanged =
      prevTargetRef.current[0] !== cameraTarget[0] ||
      prevTargetRef.current[1] !== cameraTarget[1] ||
      prevTargetRef.current[2] !== cameraTarget[2];
    const presetChanged = prevPresetRef.current !== cameraPreset;

    if (targetChanged || presetChanged) {
      prevTargetRef.current = cameraTarget;
      prevPresetRef.current = cameraPreset;
      isTransitioningRef.current = true;
      transitionProgressRef.current = 0;
    }
  }, [cameraTarget, cameraPreset, interiorWarehouseId]);

  useFrame(({ camera }, delta) => {
    // Advance simulation
    tickSimulation(delta);

    const controls = controlsRef.current;
    if (!controls) return;

    // Smooth transition to new target when user clicks warehouse or truck
    if (isTransitioningRef.current) {
      transitionProgressRef.current = Math.min(1, transitionProgressRef.current + delta * 2.5);
      const t = transitionProgressRef.current;
      // Smooth cubic ease out
      const ease = 1 - Math.pow(1 - t, 3);

      if (interiorWarehouseId || cameraPreset === 'INTERIOR') {
        controls.target.lerp(scratchTargetVec.current.set(...cameraTarget), 0.15);
        camera.position.lerp(
          scratchCamVec.current.set(cameraTarget[0], cameraTarget[1] + 6, cameraTarget[2] + 16),
          0.12
        );
      } else if (cameraPreset === 'TOP_DOWN') {
        // True 90-degree top-down satellite view centered on campus
        controls.target.lerp(scratchTargetVec.current.set(0, 0, 18), 0.18);
        camera.position.lerp(
          scratchCamVec.current.set(0, 135, 18.01),
          0.18
        );
      } else {
        controls.target.lerp(scratchTargetVec.current.set(...cameraTarget), 0.12);
      }

      controls.update();

      if (t >= 1) {
        if (cameraPreset === 'TOP_DOWN') {
          controls.target.set(0, 0, 18);
          camera.position.set(0, 135, 18.01);
          controls.update();
        }
        isTransitioningRef.current = false;
      }
    } else if (cameraPreset === 'CHASE' && selectedEntity?.type === 'TRUCK') {
      // Dynamic vehicle chase camera
      const selectedTruck = trucks.find((t) => t.id === selectedEntity.id);
      if (selectedTruck) {
        const angle = selectedTruck.rotation3D[1];
        const chasePos = new THREE.Vector3(
          selectedTruck.position3D[0] - Math.sin(angle) * 16,
          selectedTruck.position3D[1] + 6.5,
          selectedTruck.position3D[2] - Math.cos(angle) * 16
        );
        camera.position.lerp(chasePos, 0.08);
        controls.target.lerp(new THREE.Vector3(...selectedTruck.position3D), 0.1);
        controls.update();
      }
    }
  });

  return null;
}

export const TransportViewport3D: React.FC = () => {
  const warehouses = useFleetStore((s) => s.warehouses);
  const trucks = useFleetStore((s) => s.trucks);
  const resetCamera = useFleetStore((s) => s.resetCamera);
  const theme = useFleetStore((s) => s.theme);
  const interiorWarehouseId = useFleetStore((s) => s.interiorWarehouseId);
  const selectedEntity = useFleetStore((s) => s.selectedEntity);
  const cameraPreset = useFleetStore((s) => s.cameraPreset);

  const controlsRef = useRef<OrbitControlsImpl>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    isOpen: false,
    x: 0,
    y: 0
  });

  const [inspectionModal, setInspectionModal] = useState<{
    isOpen: boolean;
    type: 'GATE' | 'WIM';
  }>({
    isOpen: false,
    type: 'GATE'
  });

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    // Default context menu target based on currently selected entity or ground
    let targetEntity = undefined;
    if (selectedEntity) {
      targetEntity = {
        type: selectedEntity.type as any,
        id: selectedEntity.id
      };
    }
    setContextMenu({
      isOpen: true,
      x: e.clientX,
      y: e.clientY,
      targetEntity
    });
  };

  const isLight = theme === 'light';
  const bgColor = isLight ? '#eef2f6' : '#0b0f19';
  const fogColor = isLight ? '#e2e8f0' : '#0b0f19';
  const cellColor = isLight ? '#cbd5e1' : '#1e293b';
  const sectionColor = isLight ? '#94a3b8' : '#334155';

  return (
    <div 
      ref={containerRef}
      onContextMenu={handleContextMenu}
      className="relative w-full h-full overflow-hidden select-none transition-colors duration-300 cursor-grab active:cursor-grabbing"
      style={{ backgroundColor: bgColor }}
    >
      <Canvas
        camera={{ position: [0, 42, 56], fov: 45 }}
        gl={{ 
          antialias: true, 
          powerPreference: 'high-performance'
        }}
        shadows={{ type: THREE.PCFShadowMap }}
        onPointerMissed={() => {
          if (!interiorWarehouseId) resetCamera();
        }}
      >
        <color attach="background" args={[bgColor]} />

        {/* Crisp Studio Architectural Key Lighting with Extended High-Res Shadows */}
        <ambientLight intensity={isLight ? 1.2 : 0.75} />
        <directionalLight
          position={[45, 80, 50]}
          intensity={isLight ? 2.6 : 2.1}
          color="#ffffff"
          castShadow
          shadow-bias={-0.0004}
          shadow-mapSize-width={4096}
          shadow-mapSize-height={4096}
          shadow-camera-near={1}
          shadow-camera-far={320}
          shadow-camera-left={-95}
          shadow-camera-right={95}
          shadow-camera-top={95}
          shadow-camera-bottom={-95}
        />
        {/* Terminal Rim & Skylight Fill */}
        <pointLight position={[-40, 30, -30]} intensity={0.6} color="#007AFF" />
        <pointLight position={[40, 30, 40]} intensity={0.6} color="#34C759" />

        {/* Dynamic Ground Grid (Architectural Coordinate Lines) */}
        <Grid
          infiniteGrid
          position={[0, -0.01, 0]}
          cellSize={2}
          sectionSize={8}
          cellColor={cellColor}
          sectionColor={sectionColor}
          fadeDistance={120}
          fadeStrength={1.5}
        />

        {/* Real-World Non-Interactive OSM Surroundings */}
        {!interiorWarehouseId && <RealWorldSurroundings3D />}

        {/* 3D Highway Road Corridors */}
        {!interiorWarehouseId && <HighwayRoadNetwork />}

        {/* Perimeter Gatehouse & Weigh-in-Motion Scale Station with Interactive Click Handlers */}
        {!interiorWarehouseId && (
          <CampusSecurityAndScaleStation
            onOpenGateModal={() => setInspectionModal({ isOpen: true, type: 'GATE' })}
            onOpenScaleModal={() => setInspectionModal({ isOpen: true, type: 'WIM' })}
          />
        )}

        {/* Automated Yard Hostlers & Loading Bay Forklift Shuttles */}
        {!interiorWarehouseId && (
          <YardOperations3D warehouses={warehouses} trucks={trucks} />
        )}

        {/* Interactive 3D Warehouses with Exploded-Roof capability */}
        {warehouses.map((wh) => {
          const hasActiveBayOps = trucks.some(
            (t) => t.currentWarehouseId === wh.id && (t.status === 'LOADING' || t.status === 'UNLOADING')
          );
          return (
            <React.Fragment key={wh.id}>
              <Warehouse3D warehouse={wh} />
              {((interiorWarehouseId === wh.id) ||
                (selectedEntity?.type === 'WAREHOUSE' && selectedEntity.id === wh.id) ||
                hasActiveBayOps) && (
                <WarehouseInterior3D warehouse={wh} />
              )}
            </React.Fragment>
          );
        })}

        {/* Interactive 3D Trucks with Volumetric Beams & Tail Lights */}
        {trucks.map((truck) => (
          <Truck3D key={truck.id} truck={truck} />
        ))}

        {/* 3D Curved GPS Route Path displayed only when a truck is selected */}
        {!interiorWarehouseId && selectedEntity?.type === 'TRUCK' && (() => {
          const selectedTruck = trucks.find((t) => t.id === selectedEntity.id);
          return selectedTruck ? (
            <RoutePath key={`route-${selectedTruck.id}`} truck={selectedTruck} warehouses={warehouses} />
          ) : null;
        })()}

        {/* Camera Rig & Orbit Controls */}
        <FluidCameraRig controlsRef={controlsRef} />
        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.08} // Smooth Apple inertial deceleration
          rotateSpeed={0.8}
          zoomSpeed={1.2}
          panSpeed={0.9}
          screenSpacePanning={true} // Fluid planar panning with right-click or two-finger drag
          minDistance={interiorWarehouseId ? 3.5 : 8}
          maxDistance={interiorWarehouseId ? 35 : 180}
          minPolarAngle={0}
          maxPolarAngle={cameraPreset === 'TOP_DOWN' ? 0.01 : Math.PI / 2.05} // Lock vertical tilt in Satellite 2D mode
        />
        <Environment preset={isLight ? 'dawn' : 'city'} />
      </Canvas>

      {/* Floating 3D Apple Glass Context Menu */}
      <ViewportContextMenu
        menuState={contextMenu}
        onClose={() => setContextMenu((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Interactive Gatehouse ANPR & WIM Scale Inspection Modal */}
      <GateInspectionModal
        isOpen={inspectionModal.isOpen}
        type={inspectionModal.type}
        onClose={() => setInspectionModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
