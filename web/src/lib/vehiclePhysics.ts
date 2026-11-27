import { Truck, Warehouse } from '../types/transport';

export interface PhysicsStepResult {
  x: number;
  z: number;
  yaw: number;
  trailerYaw: number;
  speedKmh: number;
  emergencyStop: boolean;
}

const WHEELBASE_TRACTOR = 3.8; // meters
const WHEELBASE_TRAILER = 6.8; // meters
const MAX_STEER_RAD = 0.58; // ~33 deg front wheel lock
const WORLD_TIME_SCALE = 0.22; // visual simulation speed multiplier
const CANDIDATE_OFFSETS = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4];
const RAY_DISTANCES = [5, 10, 15];

export function normalizeAngle(a: number): number {
  let res = a;
  while (res < -Math.PI) res += Math.PI * 2;
  while (res > Math.PI) res -= Math.PI * 2;
  return res;
}

function isBlockedByWarehouse(x: number, z: number, warehouses: Warehouse[], margin: number): boolean {
  for (const w of warehouses) {
    const hw = w.dimensions[0] / 2 + margin;
    const hd = w.dimensions[2] / 2 + margin;
    if (Math.abs(x - w.position3D[0]) < hw && Math.abs(z - w.position3D[2]) < hd) {
      return true;
    }
  }
  return false;
}

function isBlockedByTruck(
  x: number,
  z: number,
  selfId: string,
  otherTrucks: Truck[],
  minDist: number
): boolean {
  for (const o of otherTrucks) {
    if (o.id === selfId) continue;
    if (Math.hypot(x - o.position3D[0], z - o.position3D[2]) < minDist) return true;
    const tx = o.position3D[0] - Math.sin(o.rotation3D[1]) * 5.8;
    const tz = o.position3D[2] - Math.cos(o.rotation3D[1]) * 5.8;
    if (Math.hypot(x - tx, z - tz) < minDist) return true;
  }
  return false;
}

/**
 * Pure-pursuit steering with multi-ray obstacle avoidance, bicycle-model
 * tractor kinematics, and fifth-wheel articulated trailer physics.
 */
export function stepVehicleKinematics(params: {
  truck: Truck;
  targetCoords: [number, number, number];
  warehouses: Warehouse[];
  otherTrucks: Truck[];
  desiredSpeedKmh: number;
  reverseMode?: boolean;
  parkedRotY?: number;
  dt: number;
}): PhysicsStepResult {
  const { truck, targetCoords, warehouses, otherTrucks, desiredSpeedKmh, reverseMode, parkedRotY = 0, dt } = params;

  let x = truck.position3D[0];
  let z = truck.position3D[2];
  let yaw = truck.rotation3D[1];

  const dx = targetCoords[0] - x;
  const dz = targetCoords[2] - z;
  const dist = Math.hypot(dx, dz);

  // 1. Determine target heading & speed
  let targetHeading = Math.atan2(dx, dz);
  let targetSpeedKmh = desiredSpeedKmh;
  let emergencyStop = false;

  if (reverseMode) {
    // Articulated reverse parking: aim rear of trailer at bay, then straighten cab
    const angleRearToBay = Math.atan2(-dx, -dz);
    const blend = Math.max(0, Math.min(1, (dist - 1.5) / 8.0));
    const desiredTrailerYaw = parkedRotY + normalizeAngle(angleRearToBay - parkedRotY) * blend;
    const trailerErr = normalizeAngle(desiredTrailerYaw - yaw);
    const jackknife = dist > 2.5 ? Math.max(-0.58, Math.min(0.58, -trailerErr * 1.6)) : 0;
    targetHeading = desiredTrailerYaw + jackknife;
    targetSpeedKmh = -Math.abs(desiredSpeedKmh);
  } else {
    // Forward multi-ray clearance check across candidate headings
    let bestScore = -Infinity;
    let centerClearance = 18;

    for (const off of CANDIDATE_OFFSETS) {
      const testAngle = normalizeAngle(targetHeading + off);
      let clearance = 18;
      for (const r of RAY_DISTANCES) {
        const rx = x + Math.sin(testAngle) * r;
        const rz = z + Math.cos(testAngle) * r;
        if (isBlockedByWarehouse(rx, rz, warehouses, 3.0) || isBlockedByTruck(rx, rz, truck.id, otherTrucks, 3.8)) {
          clearance = r;
          break;
        }
      }
      if (off === 0) centerClearance = clearance;
      const continuity = Math.abs(normalizeAngle(testAngle - yaw));
      const score = clearance * 2.6 - Math.abs(off) * 5.5 - continuity * 1.4;
      if (score > bestScore) {
        bestScore = score;
        targetHeading = testAngle;
      }
    }

    const turnErr = Math.abs(normalizeAngle(targetHeading - yaw));
    if (turnErr > 0.65) targetSpeedKmh = Math.min(targetSpeedKmh, 26);
    else if (turnErr > 0.3) targetSpeedKmh = Math.min(targetSpeedKmh, 46);

    if (centerClearance <= 5 && bestScore < 0) {
      targetSpeedKmh = 0;
      emergencyStop = true;
    } else if (centerClearance <= 10 && bestScore < 10) {
      targetSpeedKmh = Math.min(targetSpeedKmh, 16);
    }
  }

  // 2. Smooth acceleration / braking
  const currentSignedKmh = reverseMode ? -(truck.telemetry.speedKmh || 10) : (truck.telemetry.speedKmh || 0);
  const accelKmhPerSec = Math.abs(targetSpeedKmh) > Math.abs(currentSignedKmh) ? 28 : 65;
  const maxStepKmh = accelKmhPerSec * dt;
  const nextSignedKmh = emergencyStop
    ? 0
    : Math.abs(targetSpeedKmh - currentSignedKmh) <= maxStepKmh
      ? targetSpeedKmh
      : currentSignedKmh + Math.sign(targetSpeedKmh - currentSignedKmh) * maxStepKmh;

  const vWorld = ((nextSignedKmh * 1000) / 3600) * WORLD_TIME_SCALE;

  // 3. Bicycle-model steering
  const headingErr = normalizeAngle(targetHeading - yaw);
  const steerAngle = Math.max(-MAX_STEER_RAD, Math.min(MAX_STEER_RAD, headingErr * 1.4));
  const angularVel = (Math.abs(vWorld) / WHEELBASE_TRACTOR) * Math.tan(steerAngle);
  yaw = normalizeAngle(yaw + angularVel * dt * (reverseMode ? -1 : 1));

  // 4. Integrate position along tractor heading
  if (reverseMode) {
    x += (dx / Math.max(0.01, dist)) * Math.min(Math.abs(vWorld) * dt, dist);
    z += (dz / Math.max(0.01, dist)) * Math.min(Math.abs(vWorld) * dt, dist);
  } else {
    x += Math.sin(yaw) * vWorld * dt;
    z += Math.cos(yaw) * vWorld * dt;
  }

  // 5. Warehouse AABB safety clamp
  const margin = reverseMode ? 1.2 : 2.4;
  for (const w of warehouses) {
    const hw = w.dimensions[0] / 2 + margin;
    const hd = w.dimensions[2] / 2 + margin;
    const rx = x - w.position3D[0];
    const rz = z - w.position3D[2];
    if (Math.abs(rx) < hw && Math.abs(rz) < hd) {
      if (hw - Math.abs(rx) < hd - Math.abs(rz)) {
        x = w.position3D[0] + Math.sign(rx || 1) * hw;
      } else {
        z = w.position3D[2] + Math.sign(rz || 1) * hd;
      }
    }
  }

  // 6. Fifth-wheel trailer kinematics
  const trailerYaw = reverseMode
    ? parkedRotY + normalizeAngle(Math.atan2(-dx, -dz) - parkedRotY) * Math.max(0, Math.min(1, (dist - 1.5) / 8.0))
    : normalizeAngle(yaw - (vWorld / WHEELBASE_TRAILER) * Math.sin(headingErr) * dt);

  return {
    x,
    z,
    yaw,
    trailerYaw,
    speedKmh: Math.round(Math.abs(nextSignedKmh)),
    emergencyStop
  };
}
