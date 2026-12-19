import {
  dist,
  distSq,
  getPlanetCrashRadius,
  getPlanetPosition,
  isOutOfBounds,
  PHYSICS_DT,
  PROBE_RADIUS,
  stepProbePhysics,
  stepVerlet,
} from './physics';
import type {
  LevelDef,
  PlanetDef,
  PlanetKind,
  ProbeState,
  StarDef,
  Vec2,
} from './types';

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function simulateEndlessShot(
  level: LevelDef,
  frac: number,
  angle: number
): { won: boolean; path: Vec2[]; minClearance: number; inView: boolean } {
  if (!level.target) return { won: false, path: [], minClearance: 0, inView: false };
  const target = level.target;
  const maxSteps = Math.round(4.8 / PHYSICS_DT);
  const speed = level.maxLaunchSpeed * frac;
  let pos: Vec2 = { ...level.spawn };
  let vel: Vec2 = { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed };
  const path: Vec2[] = [];
  let minClearance = Infinity;
  let inView = true;

  for (let s = 0; s < maxSteps; s++) {
    const t = s * PHYSICS_DT;
    const next = stepVerlet(pos, vel, level.planets, t, PHYSICS_DT);
    pos = next.pos;
    vel = next.vel;

    if (s % 4 === 0) path.push({ x: pos.x, y: pos.y });
    if (pos.y < 60 || pos.y > level.worldHeight - 60) {
      inView = false;
    }

    for (const planet of level.planets) {
      const pPos = getPlanetPosition(planet, level.planets, t + PHYSICS_DT);
      const clearance = dist(pos, pPos) - getPlanetCrashRadius(planet) - PROBE_RADIUS;
      if (clearance < minClearance) minClearance = clearance;
      if (clearance <= 0) {
        return { won: false, path, minClearance, inView };
      }
    }

    if (distSq(pos, target) <= (target.radius + PROBE_RADIUS * 0.5) ** 2) {
      return { won: path.length >= 10, path, minClearance, inView };
    }

    if (isOutOfBounds(pos, level)) {
      return { won: false, path, minClearance, inView };
    }
  }
  return { won: false, path, minClearance, inView };
}

function findSolvableStretchWithStars(
  level: LevelDef
): { frac: number; angle: number; stars: StarDef[] } | null {
  for (let frac = 0.52; frac <= 0.96; frac += 0.07) {
    for (let angle = -0.95; angle <= 0.95; angle += 0.05) {
      const run = simulateEndlessShot(level, frac, angle);
      if (!run.won || !run.inView || run.minClearance < 16 || run.path.length < 16) {
        continue;
      }

      // Ensure human-playable angle tolerance
      const n1 = simulateEndlessShot(level, frac, angle - 0.012);
      const n2 = simulateEndlessShot(level, frac, angle + 0.012);
      if (!n1.won || !n2.won) continue;

      const p1 = run.path[Math.floor(run.path.length * 0.25)];
      const p2 = run.path[Math.floor(run.path.length * 0.52)];
      const p3 = run.path[Math.floor(run.path.length * 0.78)];
      const stars: StarDef[] = [p1, p2, p3].map((pt, idx) => ({
        id: `end-${level.id - 1}-s${idx}`,
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        radius: 13,
      }));

      // Verify none of the 3 stars overlap any planet and all 3 collect cleanly in one shot
      const starOverlapsPlanet = stars.some((star) =>
        level.planets.some(
          (pl) => dist(star, pl) < pl.radius + star.radius + 10
        )
      );
      if (starOverlapsPlanet) continue;

      const verifyLevel: LevelDef = { ...level, stars };
      const speed = level.maxLaunchSpeed * frac;
      const probe: ProbeState = {
        pos: { ...level.spawn },
        vel: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
        radius: PROBE_RADIUS,
        launched: true,
        trail: [],
      };
      const collected = new Set<string>();
      const maxSteps = Math.round(4.8 / PHYSICS_DT);
      let verifiedWin = false;
      for (let s = 0; s < maxSteps; s++) {
        const outcomes = stepProbePhysics(
          probe,
          verifyLevel,
          s * PHYSICS_DT,
          collected,
          undefined,
          PHYSICS_DT
        );
        if (outcomes.some((o) => o.type === 'hit_target')) {
          verifiedWin = collected.size === 3;
          break;
        }
        if (
          outcomes.some(
            (o) => o.type === 'crash_planet' || o.type === 'out_of_bounds'
          )
        ) {
          break;
        }
      }

      if (verifiedWin) {
        return { frac, angle, stars };
      }
    }
  }
  return null;
}

function buildStretch(
  spawn: Vec2,
  existingPlanets: PlanetDef[],
  padIndex: number,
  baseSeed: number
): {
  targetPad: Vec2;
  newPlanets: PlanetDef[];
  stars: StarDef[];
  bounds: LevelDef['bounds'];
} {
  const worldHeight = 720;
  const bodyCount = Math.min(7, 1 + Math.floor(padIndex / 2));

  for (let attempt = 0; attempt < 40; attempt++) {
    const rng = mulberry32(baseSeed + padIndex * 9973 + attempt * 131);
    const span = 880 + rng() * 110;
    const targetPad: Vec2 = {
      x: Math.round(spawn.x + span),
      y: Math.round(165 + rng() * 390),
    };

    const allowedKinds: PlanetKind[] = ['standard'];
    if (padIndex >= 2) allowedKinds.push('dense');
    if (padIndex >= 4) allowedKinds.push('repulsor');
    if (padIndex >= 6) allowedKinds.push('blackhole');

    const newPlanets: PlanetDef[] = [];
    let guard = 0;

    while (newPlanets.length < bodyCount && guard < 220) {
      guard++;

      const wantMoon =
        padIndex >= 8 &&
        newPlanets.some((p) => p.kind === 'standard') &&
        rng() < 0.18;

      if (wantMoon) {
        const parents = newPlanets.filter((p) => p.kind === 'standard');
        const parent = parents[Math.floor(rng() * parents.length)];
        const orbitRadius = parent.radius + 48 + rng() * 22;
        if (
          parent.x - orbitRadius > spawn.x + 150 &&
          parent.x + orbitRadius < targetPad.x - 150 &&
          parent.y - orbitRadius > 60 &&
          parent.y + orbitRadius < worldHeight - 60
        ) {
          newPlanets.push({
            id: `end-${padIndex}-p${newPlanets.length}`,
            kind: 'moon',
            x: parent.x,
            y: parent.y,
            radius: 14,
            gravity: 0.55,
            parentId: parent.id,
            orbitRadius,
            orbitSpeed: (rng() < 0.5 ? -1 : 1) * (0.9 + rng() * 0.4),
            initialAngle: rng() * Math.PI * 2,
          });
          continue;
        }
      }

      const kind = allowedKinds[Math.floor(rng() * allowedKinds.length)];
      let radius = 34 + rng() * 14;
      let gravity = 1.05 + rng() * 0.5;
      if (kind === 'dense') {
        radius = 19 + rng() * 4;
        gravity = 1.8 + rng() * 0.45;
      } else if (kind === 'repulsor') {
        radius = 28 + rng() * 8;
        gravity = -(1.25 + rng() * 0.4);
      } else if (kind === 'blackhole') {
        radius = 26 + rng() * 5;
        gravity = 2.4 + rng() * 0.55;
      }

      const x = spawn.x + 175 + rng() * (span - 345);
      const y = 95 + rng() * (worldHeight - 190);
      const pos = { x, y };

      if (dist(pos, spawn) < radius + 125) continue;
      if (dist(pos, targetPad) < radius + 125) continue;

      let overlaps = false;
      for (const other of [...existingPlanets, ...newPlanets]) {
        if (other.kind === 'moon') continue;
        if (dist(pos, other) < radius + other.radius + 54) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      newPlanets.push({
        id: `end-${padIndex}-p${newPlanets.length}`,
        kind,
        x,
        y,
        radius,
        gravity,
      });
    }

    const bounds = {
      minX: spawn.x - 280,
      maxX: targetPad.x + 280,
      minY: -220,
      maxY: worldHeight + 220,
    };

    const candidate: LevelDef = {
      id: padIndex + 1,
      name: `PAD ${padIndex}`,
      subtitle: '',
      worldWidth: targetPad.x + 200,
      worldHeight,
      spawn,
      freeFloating: false,
      target: { x: targetPad.x, y: targetPad.y, radius: 34 },
      planets: [...existingPlanets, ...newPlanets],
      stars: [],
      maxLaunchSpeed: 590,
      bounds,
      isEndless: true,
    };

    const solved = findSolvableStretchWithStars(candidate);
    if (solved) {
      return { targetPad, newPlanets, stars: solved.stars, bounds };
    }
  }

  // Fallback clean 1-planet stretch with verified curved 3-star path
  const targetPad = { x: spawn.x + 920, y: 360 };
  const newPlanets: PlanetDef[] = [
    {
      id: `end-fb-${padIndex}`,
      kind: 'standard',
      x: spawn.x + 460,
      y: 360,
      radius: 46,
      gravity: 1.45,
    },
  ];
  const fallbackBounds = {
    minX: spawn.x - 280,
    maxX: targetPad.x + 280,
    minY: -220,
    maxY: worldHeight + 220,
  };
  const fallbackSolved = findSolvableStretchWithStars({
    id: padIndex + 1,
    name: `PAD ${padIndex}`,
    subtitle: '',
    worldWidth: targetPad.x + 200,
    worldHeight,
    spawn,
    freeFloating: false,
    target: { x: targetPad.x, y: targetPad.y, radius: 34 },
    planets: newPlanets,
    stars: [],
    maxLaunchSpeed: 590,
    bounds: fallbackBounds,
    isEndless: true,
  });
  const stars: StarDef[] = fallbackSolved
    ? fallbackSolved.stars
    : [
        { id: `end-fbs-${padIndex}-0`, x: spawn.x + 290, y: 245, radius: 13 },
        { id: `end-fbs-${padIndex}-1`, x: spawn.x + 460, y: 215, radius: 13 },
        { id: `end-fbs-${padIndex}-2`, x: spawn.x + 645, y: 255, radius: 13 },
      ];
  return {
    targetPad,
    newPlanets,
    stars,
    bounds: fallbackBounds,
  };
}

export function createEndlessWorld(baseSeed = 4242): LevelDef {
  const spawn: Vec2 = { x: 170, y: 360 };
  const stretch = buildStretch(spawn, [], 0, baseSeed);
  return {
    id: 1,
    name: 'PAD 0',
    subtitle: '',
    worldWidth: stretch.targetPad.x + 220,
    worldHeight: 720,
    spawn,
    freeFloating: false,
    target: { x: stretch.targetPad.x, y: stretch.targetPad.y, radius: 34 },
    planets: stretch.newPlanets,
    stars: stretch.stars,
    maxLaunchSpeed: 590,
    bounds: stretch.bounds,
    isEndless: true,
    pastLaunchpads: [],
  };
}

export function advanceEndlessWorld(
  current: LevelDef,
  padsCleared: number,
  baseSeed = 4242
): LevelDef {
  const newSpawn: Vec2 = current.target
    ? { x: current.target.x, y: current.target.y }
    : { ...current.spawn };

  const pastLaunchpads = [...(current.pastLaunchpads ?? []), { ...current.spawn }].slice(-6);
  const keptPlanets = current.planets.filter((p) => p.x >= newSpawn.x - 900);
  const stretch = buildStretch(newSpawn, keptPlanets, padsCleared, baseSeed);

  return {
    id: padsCleared + 1,
    name: `PAD ${padsCleared}`,
    subtitle: '',
    worldWidth: stretch.targetPad.x + 220,
    worldHeight: 720,
    spawn: newSpawn,
    freeFloating: false,
    target: { x: stretch.targetPad.x, y: stretch.targetPad.y, radius: 34 },
    planets: [...keptPlanets, ...stretch.newPlanets],
    stars: stretch.stars,
    maxLaunchSpeed: 590,
    bounds: stretch.bounds,
    isEndless: true,
    pastLaunchpads,
  };
}
