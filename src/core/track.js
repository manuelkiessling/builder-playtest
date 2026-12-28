import { gravity } from "./mechanics.js";

// Horizontal course, in the same left-positive convention as yaw. The
// nose can rotate without the path bending, e.g. in a sideslip or spin.
export function trackSegment(a, b) {
  const dt = b.t - a.t;
  const v0 = Math.hypot(a.vx, a.vz),
    v1 = Math.hypot(b.vx, b.vz);
  if (!(dt > 0) || Math.min(v0, v1) < 0.5) return null;
  const angle = Math.atan2(
    a.vz * b.vx - a.vx * b.vz,
    a.vx * b.vx + a.vz * b.vz,
  );
  const speed = (v0 + v1) / 2;
  const rate = angle / dt;
  return {
    angle,
    rate,
    distance: speed * dt,
    radius: rate ? speed / Math.abs(rate) : Infinity,
    lateralG: (speed * rate) / gravity,
  };
}

// Pure kinematic extrapolation at constant speed and course rate, at
// most half a circle. No assumptions about the assembly or its controls.
export function trackPreview({ x, z, vx, vz }, rate, seconds) {
  if (Math.hypot(vx, vz) < 0.5) return [];
  const duration = Math.min(seconds, Math.PI / Math.abs(rate));
  const points = [{ x, z }];
  for (let i = 1; i <= 24; i++) {
    const t = (duration * i) / 24;
    const a = rate * t;
    const forward = Math.abs(a) < 1e-6 ? t : Math.sin(a) / rate;
    const side = Math.abs(a) < 1e-6 ? 0 : (1 - Math.cos(a)) / rate;
    points.push({
      x: x + vx * forward + vz * side,
      z: z + vz * forward - vx * side,
    });
  }
  return points;
}

// Downsample only the display. Keep a bounded history for a complete lap.
// The observer never retains the machine's parts or writes into its motion.
export function trackRecorder() {
  let prev,
    rate = 0;
  const trail = [];
  return ({ t, x, z, vx, vz, y }) => {
    if (prev && t < prev.t) {
      trail.length = 0;
      prev = undefined;
      rate = 0;
    }
    if (prev && t - prev.t < 0.08) return;
    const point = { t, x, z, vx, vz };
    const segment = prev && trackSegment(prev, point);
    if (segment)
      rate += (segment.rate - rate) * (1 - Math.exp(-(t - prev.t) / 0.17));
    else rate = 0;
    prev = point;
    const speed = Math.hypot(vx, vz);
    if (
      trail.length === 0 ||
      Math.hypot(x - trail.at(-1).x, z - trail.at(-1).z) > 0.5
    ) {
      trail.push(point);
      if (trail.length > 480) trail.shift();
    }
    const preview = trackPreview(point, rate, y > 1 ? 10 : 4);
    return {
      trail,
      preview,
      radius: rate ? speed / Math.abs(rate) : Infinity,
      lateralG: (speed * rate) / gravity,
    };
  };
}
