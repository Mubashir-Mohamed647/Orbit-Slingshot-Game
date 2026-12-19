import type {
  BossConfig,
  BossRuntimeState,
  LevelDef,
  PlanetDef,
  ProbeState,
  StepOutcome,
  Vec2,
} from './types';

export const PHYSICS_DT = 1 / 120;
export const PROBE_RADIUS = 8;
export const GRAVITY_CONSTANT = 12_000_000;
export const SOFTENING_SQ = 140;
export const OUT_OF_BOUNDS_MARGIN = 220;
export const PREVIEW_DURATION_SEC = 1.5;

export function distSq(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

export function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function getPlanetPosition(
  planet: PlanetDef,
  allPlanets: PlanetDef[],
  timeSec: number
): Vec2 {
  if (planet.kind === 'moon' && planet.parentId) {
    const parent = allPlanets.find((p) => p.id === planet.parentId);
    if (parent) {
      const parentPos = getPlanetPosition(parent, allPlanets, timeSec);
      const angle = (planet.initialAngle ?? 0) + (planet.orbitSpeed ?? 1) * timeSec;
      const r = planet.orbitRadius ?? 70;
      return {
        x: parentPos.x + Math.cos(angle) * r,
        y: parentPos.y + Math.sin(angle) * r,
      };
    }
  }
  return { x: planet.x, y: planet.y };
}

export function isAngleInBossBreach(angle: number, breachHalfAngle: number): boolean {
  const diffFromLeft = Math.abs(
    Math.atan2(Math.sin(angle - Math.PI), Math.cos(angle - Math.PI))
  );
  return diffFromLeft <= breachHalfAngle;
}

export function computeGravityAcceleration(
  pos: Vec2,
  planets: PlanetDef[],
  timeSec: number
): Vec2 {
  let ax = 0;
  let ay = 0;

  for (let i = 0; i < planets.length; i++) {
    const planet = planets[i];
    const pPos = getPlanetPosition(planet, planets, timeSec);
    const dx = pPos.x - pos.x;
    const dy = pPos.y - pos.y;
    const r2 = dx * dx + dy * dy + SOFTENING_SQ;
    const invR3 = 1 / (r2 * Math.sqrt(r2));
    const strength = planet.gravity * GRAVITY_CONSTANT;
    ax += dx * strength * invR3;
    ay += dy * strength * invR3;
  }

  return { x: ax, y: ay };
}

export function stepVerlet(
  pos: Vec2,
  vel: Vec2,
  planets: PlanetDef[],
  timeSec: number,
  dt: number = PHYSICS_DT
): { pos: Vec2; vel: Vec2 } {
  const a0 = computeGravityAcceleration(pos, planets, timeSec);
  const nextPos: Vec2 = {
    x: pos.x + vel.x * dt + 0.5 * a0.x * dt * dt,
    y: pos.y + vel.y * dt + 0.5 * a0.y * dt * dt,
  };
  const a1 = computeGravityAcceleration(nextPos, planets, timeSec + dt);
  const nextVel: Vec2 = {
    x: vel.x + 0.5 * (a0.x + a1.x) * dt,
    y: vel.y + 0.5 * (a0.y + a1.y) * dt,
  };
  return { pos: nextPos, vel: nextVel };
}

export function isOutOfBounds(pos: Vec2, level: LevelDef): boolean {
  if (level.bounds) {
    return (
      pos.x < level.bounds.minX ||
      pos.x > level.bounds.maxX ||
      pos.y < level.bounds.minY ||
      pos.y > level.bounds.maxY
    );
  }
  return (
    pos.x < -OUT_OF_BOUNDS_MARGIN ||
    pos.x > level.worldWidth + OUT_OF_BOUNDS_MARGIN ||
    pos.y < -OUT_OF_BOUNDS_MARGIN ||
    pos.y > level.worldHeight + OUT_OF_BOUNDS_MARGIN
  );
}

export function getPlanetCrashRadius(planet: PlanetDef): number {
  if (planet.kind === 'blackhole') {
    return planet.radius * 0.84;
  }
  return planet.radius * 0.92;
}

export interface BossStepResult {
  firedSalvo: boolean;
  shellImpacts: Vec2[];
  enteredPhase2: boolean;
}

export function createBossRuntime(boss: BossConfig, startCamX = 0): BossRuntimeState {
  return {
    phase: 1,
    shellHp: boss.shellLayers,
    maxShellHp: boss.shellLayers,
    hp: boss.maxHp,
    maxHp: boss.maxHp,
    x: startCamX + 1065,
    y: boss.y,
    phaseTime: 0,
    shockwaveTimer: boss.shockwaveInterval * 0.55,
    plasmaTimer: boss.plasmaInterval * 0.45,
    salvoCount: 0,
    shockwaves: [],
    plasmaOrbs: [],
    padOrbs: [],
    hitFlash: 0,
  };
}

export function spawnBossPadOrb(runtime: BossRuntimeState, padPos: Vec2): void {
  const dx = runtime.x - padPos.x;
  const dy = runtime.y - padPos.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const speed = 1320;
  runtime.padOrbs.push({
    x: padPos.x,
    y: padPos.y,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
    trail: [{ x: padPos.x, y: padPos.y }],
  });
}

export function stepBossRuntime(
  boss: BossConfig,
  runtime: BossRuntimeState,
  probePos: Vec2,
  dt: number,
  worldWidth = 5200,
  planets: PlanetDef[] = [],
  timeSec = 0,
  cameraX = 0
): BossStepResult {
  let firedSalvo = false;
  const shellImpacts: Vec2[] = [];
  let enteredPhase2 = false;

  runtime.phaseTime += dt;
  if (runtime.hitFlash > 0) {
    runtime.hitFlash = Math.max(0, runtime.hitFlash - dt);
  }

  // Boss movement: escorts on right side of viewport in Phase 1; weaves smoothly in Phase 2
  if (runtime.phase === 1) {
    const targetX = Math.min(boss.x, Math.max(1065, cameraX + 1065));
    runtime.x += (targetX - runtime.x) * Math.min(1, dt * 4.5);
    runtime.y = boss.y + Math.sin(runtime.phaseTime * 1.25) * 95;
  } else {
    const targetX = boss.x + Math.sin(runtime.phaseTime * boss.moveSpeedX) * boss.moveAmpX;
    const targetY = boss.y + Math.sin(runtime.phaseTime * boss.moveSpeedY) * boss.moveAmpY;
    runtime.x += (targetX - runtime.x) * Math.min(1, dt * 6);
    runtime.y += (targetY - runtime.y) * Math.min(1, dt * 6);
  }

  // Update launchpad attacking orbs homing into Boss outer shell
  for (let i = runtime.padOrbs.length - 1; i >= 0; i--) {
    const orb = runtime.padOrbs[i];
    const dx = runtime.x - orb.x;
    const dy = runtime.y - orb.y;
    const d = Math.hypot(dx, dy);
    const speed = 1350;
    if (d <= boss.hullRadius + 8) {
      shellImpacts.push({ x: orb.x, y: orb.y });
      runtime.padOrbs.splice(i, 1);
      runtime.hitFlash = 0.24;
      if (runtime.shellHp > 0) {
        runtime.shellHp -= 1;
        if (runtime.shellHp <= 0 && runtime.phase === 1) {
          runtime.phase = 2;
          enteredPhase2 = true;
        }
      }
      continue;
    }
    orb.vx = (dx / d) * speed;
    orb.vy = (dy / d) * speed;
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    const lastPt = orb.trail[orb.trail.length - 1];
    if (!lastPt || Math.hypot(orb.x - lastPt.x, orb.y - lastPt.y) >= 12) {
      orb.trail.push({ x: orb.x, y: orb.y });
      if (orb.trail.length > 14) orb.trail.shift();
    }
  }

  const waveInterval =
    runtime.phase === 2 ? boss.shockwaveInterval * 0.85 : boss.shockwaveInterval;
  runtime.shockwaveTimer -= dt;
  if (runtime.shockwaveTimer <= 0) {
    runtime.shockwaveTimer = waveInterval;
    runtime.shockwaves.push({
      x: runtime.x,
      y: runtime.y,
      radius: boss.hullRadius * 0.9,
      maxRadius: boss.shockwaveMaxRadius,
      speed: boss.shockwaveSpeed,
      force: boss.shockwaveForce,
      hitProbe: false,
    });
  }

  for (let i = runtime.shockwaves.length - 1; i >= 0; i--) {
    const wave = runtime.shockwaves[i];
    wave.radius += wave.speed * dt;
    if (wave.radius > wave.maxRadius) {
      runtime.shockwaves.splice(i, 1);
    }
  }

  const laserInterval =
    runtime.phase === 2 ? boss.plasmaInterval * 0.82 : boss.plasmaInterval;
  runtime.plasmaTimer -= dt;
  if (runtime.plasmaTimer <= 0) {
    firedSalvo = true;
    runtime.plasmaTimer = laserInterval;
    const mode = runtime.salvoCount % 4;
    runtime.salvoCount += 1;

    if (runtime.phase === 2) {
      // Phase 2: Indirect linear & omnidirectional salvos from all sides (not locked on probePos)
      const spin = runtime.salvoCount * 0.37;
      if (mode === 0) {
        // 8-way radial linear starburst from all directions
        const count = 8;
        for (let k = 0; k < count; k++) {
          const a = spin + (k * Math.PI * 2) / count;
          const spd = boss.plasmaSpeed * 0.88;
          const sx = runtime.x + Math.cos(a) * (boss.hullRadius + 8);
          const sy = runtime.y + Math.sin(a) * (boss.hullRadius + 8);
          runtime.plasmaOrbs.push({
            x: sx,
            y: sy,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            angle: a,
            radius: boss.plasmaRadius,
            pattern: 'sweep',
            age: 0,
            trail: [{ x: sx, y: sy }],
          });
        }
      } else if (mode === 1) {
        // Indirect fixed-angle broadside wave lanes (not tracking probePos)
        const laneAngles = [Math.PI - 0.58, Math.PI - 0.22, Math.PI + 0.22, Math.PI + 0.58];
        laneAngles.forEach((a, idx) => {
          const sx = runtime.x + Math.cos(a) * (boss.hullRadius + 8);
          const sy = runtime.y + Math.sin(a) * (boss.hullRadius + 8);
          runtime.plasmaOrbs.push({
            x: sx,
            y: sy,
            vx: Math.cos(a) * boss.plasmaSpeed * 0.86,
            vy: Math.sin(a) * boss.plasmaSpeed * 0.86,
            angle: a,
            radius: boss.plasmaRadius,
            pattern: 'wave',
            age: 0,
            waveAmp: 95,
            waveFreq: 2.8,
            wavePhase: idx * 1.5,
            perpX: -Math.sin(a),
            perpY: Math.cos(a),
            trail: [{ x: sx, y: sy }],
          });
        });
      } else if (mode === 2) {
        // 6-way omnidirectional gravity-bent bolts
        const count = 6;
        for (let k = 0; k < count; k++) {
          const a = spin * 1.2 + (k * Math.PI * 2) / count;
          const sx = runtime.x + Math.cos(a) * (boss.hullRadius + 10);
          const sy = runtime.y + Math.sin(a) * (boss.hullRadius + 10);
          runtime.plasmaOrbs.push({
            x: sx,
            y: sy,
            vx: Math.cos(a) * boss.plasmaSpeed * 0.86,
            vy: Math.sin(a) * boss.plasmaSpeed * 0.86,
            angle: a,
            radius: boss.plasmaRadius,
            pattern: 'gravity',
            age: 0,
            trail: [{ x: sx, y: sy }],
          });
        }
      } else {
        // 6-way pinwheel spiral bolts radiating in all directions
        const count = 6;
        const turnDir = runtime.salvoCount % 2 === 0 ? 0.14 : -0.14;
        for (let k = 0; k < count; k++) {
          const a = -spin + (k * Math.PI * 2) / count;
          const sx = runtime.x + Math.cos(a) * (boss.hullRadius + 8);
          const sy = runtime.y + Math.sin(a) * (boss.hullRadius + 8);
          runtime.plasmaOrbs.push({
            x: sx,
            y: sy,
            vx: Math.cos(a) * boss.plasmaSpeed * 0.88,
            vy: Math.sin(a) * boss.plasmaSpeed * 0.88,
            angle: a,
            radius: boss.plasmaRadius,
            pattern: 'arc',
            age: 0,
            turnRate: turnDir,
            trail: [{ x: sx, y: sy }],
          });
        }
      }
    } else {
      const dx = probePos.x - runtime.x;
      const dy = probePos.y - runtime.y;
      const baseAngle = Math.atan2(dy, dx);

      if (mode === 0) {
        // Sweeping staggered blaster fan
        const sweep = Math.sin(runtime.salvoCount * 1.1) * 0.18;
        const specs = [
          { offset: -0.26, speedMul: 0.9 },
          { offset: 0.0, speedMul: 1.08 },
          { offset: 0.26, speedMul: 1.2 },
        ];
        for (const s of specs) {
          const a = baseAngle + sweep + s.offset;
          const spd = boss.plasmaSpeed * s.speedMul;
          const sx = runtime.x + Math.cos(a) * (boss.hullRadius + 8);
          const sy = runtime.y + Math.sin(a) * (boss.hullRadius + 8);
          runtime.plasmaOrbs.push({
            x: sx,
            y: sy,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            angle: a,
            radius: boss.plasmaRadius,
            pattern: 'sweep',
            age: 0,
            trail: [{ x: sx, y: sy }],
          });
        }
      } else if (mode === 1) {
        // Sinusoidal weaving laser bolts
        const offsets = [-0.2, 0.03, 0.22];
        offsets.forEach((offset, idx) => {
          const a = baseAngle + offset;
          const sx = runtime.x + Math.cos(a) * (boss.hullRadius + 8);
          const sy = runtime.y + Math.sin(a) * (boss.hullRadius + 8);
          runtime.plasmaOrbs.push({
            x: sx,
            y: sy,
            vx: Math.cos(a) * boss.plasmaSpeed * 0.94,
            vy: Math.sin(a) * boss.plasmaSpeed * 0.94,
            angle: a,
            radius: boss.plasmaRadius,
            pattern: 'wave',
            age: 0,
            waveAmp: 155,
            waveFreq: 3.3,
            wavePhase: idx * 2.1,
            perpX: -Math.sin(a),
            perpY: Math.cos(a),
            trail: [{ x: sx, y: sy }],
          });
        });
      } else if (mode === 2) {
        // Gravity-slingshot lasers bent by nearby planets
        const offsets = [-0.34, 0.04, 0.34];
        for (const offset of offsets) {
          const a = baseAngle + offset;
          const sx = runtime.x + Math.cos(a) * (boss.hullRadius + 10);
          const sy = runtime.y + Math.sin(a) * (boss.hullRadius + 10);
          runtime.plasmaOrbs.push({
            x: sx,
            y: sy,
            vx: Math.cos(a) * boss.plasmaSpeed * 0.95,
            vy: Math.sin(a) * boss.plasmaSpeed * 0.95,
            angle: a,
            radius: boss.plasmaRadius,
            pattern: 'gravity',
            age: 0,
            trail: [{ x: sx, y: sy }],
          });
        }
      } else {
        // Arcing pincer laser streams curving inward from top & bottom
        const specs = [
          { offset: -0.4, turn: 0.22 },
          { offset: -0.18, turn: 0.1 },
          { offset: 0.18, turn: -0.1 },
          { offset: 0.4, turn: -0.22 },
        ];
        for (const s of specs) {
          const a = baseAngle + s.offset;
          const sx = runtime.x + Math.cos(a) * (boss.hullRadius + 8);
          const sy = runtime.y + Math.sin(a) * (boss.hullRadius + 8);
          runtime.plasmaOrbs.push({
            x: sx,
            y: sy,
            vx: Math.cos(a) * boss.plasmaSpeed * 0.98,
            vy: Math.sin(a) * boss.plasmaSpeed * 0.98,
            angle: a,
            radius: boss.plasmaRadius,
            pattern: 'arc',
            age: 0,
            turnRate: s.turn,
            trail: [{ x: sx, y: sy }],
          });
        }
      }
    }
  }

  for (let i = runtime.plasmaOrbs.length - 1; i >= 0; i--) {
    const orb = runtime.plasmaOrbs[i];
    const prevX = orb.x;
    const prevY = orb.y;
    orb.age += dt;

    if (orb.pattern === 'gravity' && planets.length > 0) {
      const accel = computeGravityAcceleration(orb, planets, timeSec);
      orb.vx += accel.x * dt;
      orb.vy += accel.y * dt;
    } else if (orb.pattern === 'arc' && orb.turnRate) {
      const rot = orb.turnRate * dt;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const nvx = orb.vx * cos - orb.vy * sin;
      const nvy = orb.vx * sin + orb.vy * cos;
      orb.vx = nvx;
      orb.vy = nvy;
    }

    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;

    if (orb.pattern === 'wave' && orb.waveAmp && orb.waveFreq) {
      const waveVel =
        Math.cos(orb.age * orb.waveFreq + (orb.wavePhase ?? 0)) * orb.waveAmp;
      orb.x += (orb.perpX ?? 0) * waveVel * dt;
      orb.y += (orb.perpY ?? 0) * waveVel * dt;
    }

    if (Math.hypot(orb.x - prevX, orb.y - prevY) > 0.01) {
      orb.angle = Math.atan2(orb.y - prevY, orb.x - prevX);
    }

    const lastPt = orb.trail[orb.trail.length - 1];
    if (!lastPt || Math.hypot(orb.x - lastPt.x, orb.y - lastPt.y) >= 14) {
      orb.trail.push({ x: orb.x, y: orb.y });
      if (orb.trail.length > 10) orb.trail.shift();
    }

    let crashedPlanet = false;
    if (orb.pattern === 'gravity') {
      for (const planet of planets) {
        const pPos = getPlanetPosition(planet, planets, timeSec);
        const crashR = getPlanetCrashRadius(planet);
        if (distSq(orb, pPos) <= crashR * crashR) {
          crashedPlanet = true;
          break;
        }
      }
    }

    if (
      crashedPlanet ||
      orb.x < -350 ||
      orb.x > worldWidth + 400 ||
      orb.y < -300 ||
      orb.y > 1020
    ) {
      runtime.plasmaOrbs.splice(i, 1);
    }
  }

  return { firedSalvo, shellImpacts, enteredPhase2 };
}

export function stepProbePhysics(
  probe: ProbeState,
  level: LevelDef,
  timeSec: number,
  collectedStarIds: Set<string>,
  bossRuntime?: BossRuntimeState,
  dt: number = PHYSICS_DT
): StepOutcome[] {
  const outcomes: StepOutcome[] = [];
  const next = stepVerlet(probe.pos, probe.vel, level.planets, timeSec, dt);
  probe.pos = next.pos;
  probe.vel = next.vel;

  // 1. Check Boss Phase 1 shell / Phase 2 exposed core breach & attacks
  if (level.boss && bossRuntime) {
    const bossPos: Vec2 = { x: bossRuntime.x, y: bossRuntime.y };

    // Shockwave knockback when ring passes over launched probe
    if (probe.launched) {
      for (const wave of bossRuntime.shockwaves) {
        if (wave.hitProbe) continue;
        const d = Math.hypot(probe.pos.x - wave.x, probe.pos.y - wave.y);
        if (Math.abs(d - wave.radius) <= 15 && d > 1) {
          wave.hitProbe = true;
          const nx = (probe.pos.x - wave.x) / d;
          const ny = (probe.pos.y - wave.y) / d;
          probe.vel.x += nx * wave.force;
          probe.vel.y += ny * wave.force;
          outcomes.push({ type: 'shockwave_push', pos: { ...probe.pos } });
        }
      }

      // Laser bolt segment hit destroys probe
      const halfLen = 16;
      const hitRadius = 4 + probe.radius * 0.75;
      for (const laser of bossRuntime.plasmaOrbs) {
        const dx = Math.cos(laser.angle) * halfLen;
        const dy = Math.sin(laser.angle) * halfLen;
        const ax = laser.x - dx;
        const ay = laser.y - dy;
        const abx = dx * 2;
        const aby = dy * 2;
        const apx = probe.pos.x - ax;
        const apy = probe.pos.y - ay;
        const abLenSq = abx * abx + aby * aby;
        const t = abLenSq > 0 ? Math.max(0, Math.min(1, (apx * abx + apy * aby) / abLenSq)) : 0.5;
        const cx = ax + abx * t;
        const cy = ay + aby * t;
        if (distSq(probe.pos, { x: cx, y: cy }) <= hitRadius * hitRadius) {
          outcomes.push({ type: 'crash_plasma', pos: { ...probe.pos } });
          return outcomes;
        }
      }
    }

    const hullHitDist = level.boss.hullRadius + probe.radius * 0.85;
    if (distSq(probe.pos, bossPos) <= hullHitDist * hullHitDist) {
      if (bossRuntime.phase === 2 && probe.launched) {
        const impactAngle = Math.atan2(
          probe.pos.y - bossPos.y,
          probe.pos.x - bossPos.x
        );
        if (isAngleInBossBreach(impactAngle, level.boss.breachHalfAngle)) {
          outcomes.push({ type: 'hit_boss_weakspot', pos: { ...probe.pos } });
          return outcomes;
        }
      }
      outcomes.push({ type: 'crash_boss_hull', pos: { ...probe.pos } });
      return outcomes;
    }
  }

  if (level.target && probe.launched) {
    const hitDist = level.target.radius + probe.radius * 0.5;
    if (distSq(probe.pos, level.target) <= hitDist * hitDist) {
      outcomes.push({ type: 'hit_target', pos: { ...probe.pos } });
      return outcomes;
    }
  }

  // 2. Collect stars along the path (only when launched)
  if (probe.launched) {
    for (const star of level.stars) {
      if (collectedStarIds.has(star.id)) continue;
      const pickupR = star.radius + probe.radius + 4;
      if (distSq(probe.pos, star) <= pickupR * pickupR) {
        collectedStarIds.add(star.id);
        outcomes.push({ type: 'star', starId: star.id });
      }
    }
  }

  // 3. Planet surface / event-horizon collision
  for (const planet of level.planets) {
    const pPos = getPlanetPosition(planet, level.planets, timeSec + dt);
    const crashR = getPlanetCrashRadius(planet) + probe.radius * 0.85;
    if (distSq(probe.pos, pPos) <= crashR * crashR) {
      outcomes.push({ type: 'crash_planet', planetId: planet.id, pos: { ...probe.pos } });
      return outcomes;
    }
  }

  // 4. Generous out-of-bounds margin
  if (isOutOfBounds(probe.pos, level)) {
    outcomes.push({ type: 'out_of_bounds', pos: { ...probe.pos } });
    return outcomes;
  }

  return outcomes;
}

export function simulateTrajectoryPreview(
  startPos: Vec2,
  startVel: Vec2,
  level: LevelDef,
  startTimeSec: number,
  durationSec: number = PREVIEW_DURATION_SEC,
  bossPos?: Vec2
): Vec2[] {
  const points: Vec2[] = [{ x: startPos.x, y: startPos.y }];
  let pos: Vec2 = { x: startPos.x, y: startPos.y };
  let vel: Vec2 = { x: startVel.x, y: startVel.y };
  const totalSteps = Math.round(durationSec / PHYSICS_DT);

  for (let i = 0; i < totalSteps; i++) {
    const t = startTimeSec + i * PHYSICS_DT;
    const next = stepVerlet(pos, vel, level.planets, t, PHYSICS_DT);
    pos = next.pos;
    vel = next.vel;

    if (i % 3 === 0 || i === totalSteps - 1) {
      points.push({ x: pos.x, y: pos.y });
    }

    // Stop preview if it hits a planet, boss hull, target, or bounds
    let hit = false;
    for (const planet of level.planets) {
      const pPos = getPlanetPosition(planet, level.planets, t + PHYSICS_DT);
      const crashR = getPlanetCrashRadius(planet) + PROBE_RADIUS * 0.85;
      if (distSq(pos, pPos) <= crashR * crashR) {
        hit = true;
        break;
      }
    }
    if (hit || isOutOfBounds(pos, level)) break;
    if (level.target) {
      const hitDist = level.target.radius + PROBE_RADIUS * 0.5;
      if (distSq(pos, level.target) <= hitDist * hitDist) break;
    }
    if (level.boss) {
      const bPos = bossPos ?? level.boss;
      const hullDist = level.boss.hullRadius + PROBE_RADIUS * 0.85;
      if (distSq(pos, bPos) <= hullDist * hullDist) break;
    }
  }

  return points;
}
