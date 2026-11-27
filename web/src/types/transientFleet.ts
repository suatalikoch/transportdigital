// Mutable 60 FPS transform cache to decouple WebGL frame updates from React reconciliation.
// Truck3D reads directly from this map inside useFrame, while Zustand UI telemetry syncs at ~4 Hz.

export interface TransientTruckTransform {
  x: number;
  y: number;
  z: number;
  rotY: number;
  trailerRotY?: number;
  speedKmh: number;
}

export const transientTruckTransforms = new Map<string, TransientTruckTransform>();

export function setTransientTruckTransform(id: string, transform: TransientTruckTransform) {
  transientTruckTransforms.set(id, transform);
}

export function getTransientTruckTransform(id: string): TransientTruckTransform | undefined {
  return transientTruckTransforms.get(id);
}
