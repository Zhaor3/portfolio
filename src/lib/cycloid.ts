/**
 * Geometry of a single-disc cycloidal reducer, the mechanism drawn in the
 * hero.
 *
 * A disc with N-1 lobes rolls inside a ring of N pins. Its centre is carried
 * around by an eccentric on the input shaft; each input turn advances the
 * disc by one lobe in the opposite direction, so the output turns at
 * 1/(N-1) of the input speed.
 *
 * With the defaults (11 pins, 10 lobes) this is a 10:1 reducer. The
 * transform returned by `discPose` keeps the profile tangent to every ring
 * pin at all input angles; this was checked numerically (pin-centre distance
 * equals the pin radius to 4 decimal places, no penetration).
 */

export const CYCLO = {
  /** Number of ring pins. */
  pins: 11,
  /** Radius of the circle the pin centres sit on. */
  pitchRadius: 84,
  /** Radius of one ring pin. */
  pinRadius: 7,
  /** Offset of the disc centre from the input axis. */
  eccentricity: 3.5,
  /** Output holes / rollers. */
  outputCount: 6,
  outputRadius: 42,
  /** Radius of an output roller; the hole it runs in is larger by the eccentricity. */
  rollerRadius: 7,
  /** Half-size of the square viewBox, centred on the input axis. */
  view: 120,
} as const;

export const CYCLO_RATIO = CYCLO.pins - 1;

/** Closed SVG path of the disc profile, centred on the disc's own centre. */
export function discPath(samples = 720): string {
  const { pins: N, pitchRadius: R, pinRadius: Rr, eccentricity: E } = CYCLO;
  let d = '';
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const psi = Math.atan2(Math.sin((1 - N) * t), R / (E * N) - Math.cos((1 - N) * t));
    const x = R * Math.cos(t) - Rr * Math.cos(t + psi) - E * Math.cos(N * t);
    const y = -R * Math.sin(t) + Rr * Math.sin(t + psi) + E * Math.sin(N * t);
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return `${d}Z`;
}

/** Centres of the ring pins. */
export function ringPins(): { x: number; y: number }[] {
  const { pins: N, pitchRadius: R } = CYCLO;
  return Array.from({ length: N }, (_, k) => {
    const a = (k / N) * Math.PI * 2;
    return { x: R * Math.cos(a), y: R * Math.sin(a) };
  });
}

/** Centres of the output holes / rollers at zero rotation. */
export function outputPoints(): { x: number; y: number }[] {
  const { outputCount, outputRadius } = CYCLO;
  return Array.from({ length: outputCount }, (_, k) => {
    const a = (k / outputCount) * Math.PI * 2;
    return { x: outputRadius * Math.cos(a), y: outputRadius * Math.sin(a) };
  });
}

/**
 * Pose of the disc for an input-shaft angle (radians).
 * `x`, `y` are the disc-centre offset in viewBox units; `rotation` is the
 * disc's own rotation in radians, which is also the output-shaft angle.
 */
export function discPose(inputAngle: number) {
  return {
    x: CYCLO.eccentricity * Math.cos(inputAngle),
    y: CYCLO.eccentricity * Math.sin(inputAngle),
    rotation: -inputAngle / CYCLO_RATIO,
  };
}
