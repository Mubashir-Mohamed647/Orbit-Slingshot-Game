import { describe, expect, it } from 'vitest';
import { advanceEndlessWorld, createEndlessWorld } from '../src/endless';
import { HARDCORE_LEVELS } from '../src/hardcoreLevels';
import { CAMPAIGN_LEVELS } from '../src/levels';
import {
  computeGravityAcceleration,
  createBossRuntime,
  dist,
  getPlanetCrashRadius,
  getPlanetPosition,
  PHYSICS_DT,
  PROBE_RADIUS,
  simulateTrajectoryPreview,
  spawnBossPadOrb,
  stepBossRuntime,
  stepProbePhysics,
} from '../src/physics';
import type { LevelDef, ProbeState, Vec2 } from '../src/types';

function simulateShot(
  level: LevelDef,
  frac: number,
  angle: number,
  startTime = 0
): {
  won: boolean;
  stars: number;
  path: Vec2[];
  minClearance: number;
  inView: boolean;
} {
  const maxSteps = Math.round(5.8 / PHYSICS_DT);
  const speed = level.maxLaunchSpeed * frac;
  const probe: ProbeState = {
    pos: { ...level.spawn },
    vel: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
    radius: PROBE_RADIUS,
    launched: true,
    trail: [],
  };
  const stars = new Set<string>();
  const path: Vec2[] = [];
  let minClearance = Infinity;
  let inView = true;

  for (let s = 0; s < maxSteps; s++) {
    const t = startTime + s * PHYSICS_DT;
    const outcomes = stepProbePhysics(probe, level, t, stars, undefined, PHYSICS_DT);
    if (s % 4 === 0) path.push({ ...probe.pos });

    if (probe.pos.y < 25 || probe.pos.y > level.worldHeight - 25) {
      inView = false;
    }

    for (const p of level.planets) {
      const pp = getPlanetPosition(p, level.planets, t);
      const clearance = dist(probe.pos, pp) - getPlanetCrashRadius(p) - PROBE_RADIUS;
      if (clearance < minClearance) minClearance = clearance;
    }

    if (outcomes.some((o) => o.type === 'hit_target')) {
      return { won: true, stars: stars.size, path, minClearance, inView };
    }
    if (
      outcomes.some((o) => o.type === 'crash_planet' || o.type === 'out_of_bounds')
    ) {
      return { won: false, stars: stars.size, path, minClearance, inView };
    }
  }
  return { won: false, stars: stars.size, path, minClearance, inView };
}

function findHumanPlayableRiskyPath(
  level: LevelDef,
  requireAllStars = false
): { frac: number; angle: number; path: Vec2[]; minClearance: number } | null {
  if (!level.target) return null;
  let best: { frac: number; angle: number; path: Vec2[]; minClearance: number; score: number } | null =
    null;

  for (let frac = 0.45; frac <= 0.98; frac += 0.025) {
    for (let angle = -1.2; angle <= 1.2; angle += 0.015) {
      const run = simulateShot(level, frac, angle, 0);
      if (!run.won || !run.inView || run.path.length < 14) continue;
      if (requireAllStars && run.stars < 3) continue;
      if (run.minClearance < 14) continue;

      // Require neighbor angles to also win so the shot isn't pixel-perfect impossible
      const n1 = simulateShot(level, frac, angle - 0.012, 0);
      const n2 = simulateShot(level, frac, angle + 0.012, 0);
      if (!n1.won || !n2.won) continue;

      // Prefer exciting risky clearance around 20–38px
      const riskPenalty = Math.abs(run.minClearance - 24);
      if (!best || riskPenalty < best.score) {
        best = { frac, angle, path: run.path, minClearance: run.minClearance, score: riskPenalty };
      }
    }
  }
  return best;
}

describe('Orbit Slingshot physics & level verification', () => {
  it('computes attractive and repulsive gravity accurately', () => {
    const pos: Vec2 = { x: 200, y: 360 };
    const attractor = computeGravityAcceleration(
      pos,
      [{ id: 'a', kind: 'standard', x: 400, y: 360, radius: 40, gravity: 1.5 }],
      0
    );
    expect(attractor.x).toBeGreaterThan(0);
    expect(attractor.y).toBeCloseTo(0);

    const repulsor = computeGravityAcceleration(
      pos,
      [{ id: 'r', kind: 'repulsor', x: 400, y: 360, radius: 40, gravity: -1.5 }],
      0
    );
    expect(repulsor.x).toBeLessThan(0);
    expect(repulsor.y).toBeCloseTo(0);
  });

  it('matches trajectory preview to actual Verlet probe flight', () => {
    const level = CAMPAIGN_LEVELS[0];
    const startVel: Vec2 = { x: 380, y: -150 };
    const preview = simulateTrajectoryPreview(level.spawn, startVel, level, 0, 1.5);
    expect(preview.length).toBeGreaterThan(10);

    const probe: ProbeState = {
      pos: { ...level.spawn },
      vel: { ...startVel },
      radius: PROBE_RADIUS,
      launched: true,
      trail: [],
    };
    const stars = new Set<string>();
    const totalSteps = Math.round(1.5 / PHYSICS_DT);
    for (let i = 0; i < totalSteps; i++) {
      const outcomes = stepProbePhysics(probe, level, i * PHYSICS_DT, stars);
      if (outcomes.some((o) => o.type === 'crash_planet' || o.type === 'out_of_bounds')) {
        break;
      }
    }

    const lastPreview = preview[preview.length - 1];
    expect(dist(probe.pos, lastPreview)).toBeLessThan(2);
  });

  it('verifies all 11 story levels have a human-playable 3-star risky trajectory', () => {
    const failed: number[] = [];
    for (let i = 0; i < 11; i++) {
      const lvl = CAMPAIGN_LEVELS[i];
      const threeStarWin = findHumanPlayableRiskyPath(lvl, true);
      if (!threeStarWin) {
        failed.push(lvl.id);
        const best = findHumanPlayableRiskyPath(lvl, false);
        if (best) {
          const p = best.path;
          const s1 = p[Math.floor(p.length * 0.25)];
          const s2 = p[Math.floor(p.length * 0.52)];
          const s3 = p[Math.floor(p.length * 0.78)];
          console.log(
            `REPOSITION_LV_${lvl.id} (frac=${best.frac.toFixed(2)}, angle=${best.angle.toFixed(2)}, clr=${best.minClearance.toFixed(1)}):`,
            JSON.stringify([
              { x: Math.round(s1.x), y: Math.round(s1.y) },
              { x: Math.round(s2.x), y: Math.round(s2.y) },
              { x: Math.round(s3.x), y: Math.round(s3.y) },
            ])
          );
        } else {
          console.log(`NO_HUMAN_PATH_LV_${lvl.id}`);
        }
      }
    }
    expect(failed).toEqual([]);
  });

  it('verifies Level 12 Boss 2-phase gauntlet, pad orbs, stars, lasers, and breached core', () => {
    const bossLevel = CAMPAIGN_LEVELS[11];
    expect(bossLevel.freeFloating).toBe(false);
    expect(bossLevel.planets.length).toBe(12);
    expect(bossLevel.launchpads?.length).toBe(6);
    expect(bossLevel.boss).toBeDefined();

    const boss = bossLevel.boss!;
    const pads = bossLevel.launchpads!;

    const stretchPaths: Vec2[][] = [];
    for (let i = 0; i < pads.length - 1; i++) {
      const stretch: LevelDef = {
        ...bossLevel,
        spawn: pads[i],
        target: { x: pads[i + 1].x, y: pads[i + 1].y, radius: 34 },
        bounds: {
          minX: pads[i].x - 280,
          maxX: pads[i + 1].x + 280,
          minY: -220,
          maxY: bossLevel.worldHeight + 220,
        },
      };
      const run = findHumanPlayableRiskyPath(stretch, false);
      expect(run, `Boss stretch ${i}->${i + 1}`).not.toBeNull();
      if (run) stretchPaths.push(run.path);
    }

    const finalStretch: LevelDef = {
      ...bossLevel,
      spawn: pads[5],
      target: { x: boss.x, y: boss.y, radius: boss.hullRadius },
      boss: undefined,
      bounds: {
        minX: pads[5].x - 280,
        maxX: bossLevel.worldWidth + 240,
        minY: -220,
        maxY: bossLevel.worldHeight + 220,
      },
    };
    const finalRun = findHumanPlayableRiskyPath(finalStretch, false);
    expect(finalRun).not.toBeNull();

    // Check all 3 boss stars come before Phase 2 (x < pads[5].x) and sit on verified Phase 1 stretch paths
    const phase1Points = stretchPaths.flat();
    const unreachableStars: string[] = [];
    for (const star of bossLevel.stars) {
      if (star.x >= pads[5].x) {
        unreachableStars.push(star.id);
        continue;
      }
      const minD = Math.min(...phase1Points.map((pt) => dist(pt, star)));
      if (minD > star.radius + PROBE_RADIUS + 4) {
        unreachableStars.push(star.id);
      }
    }
    if (unreachableStars.length > 0 && stretchPaths.length >= 5) {
      const p0 = stretchPaths[0][Math.floor(stretchPaths[0].length * 0.52)];
      const p2 = stretchPaths[2][Math.floor(stretchPaths[2].length * 0.52)];
      const p4 = stretchPaths[4][Math.floor(stretchPaths[4].length * 0.52)];
      console.log(
        'SUGGEST_BOSS_STARS:',
        JSON.stringify([
          { x: Math.round(p0.x), y: Math.round(p0.y) },
          { x: Math.round(p2.x), y: Math.round(p2.y) },
          { x: Math.round(p4.x), y: Math.round(p4.y) },
        ])
      );
    }
    expect(unreachableStars).toEqual([]);

    const runtime = createBossRuntime(boss, 0);
    expect(runtime.phase).toBe(1);
    expect(runtime.shellHp).toBe(5);
    expect(runtime.hp).toBe(5);

    // Phase 1 hull contact crashes probe
    const p1Hull: ProbeState = {
      pos: { x: runtime.x, y: runtime.y },
      vel: { x: 100, y: 0 },
      radius: PROBE_RADIUS,
      launched: true,
      trail: [],
    };
    expect(stepProbePhysics(p1Hull, bossLevel, 0, new Set(), runtime).some((o) => o.type === 'crash_boss_hull')).toBe(true);

    // Boss spawns all 4 laser patterns & shockwaves while pacing
    const seenPatterns = new Set<string>();
    for (let i = 0; i < 1100; i++) {
      stepBossRuntime(
        boss,
        runtime,
        pads[0],
        PHYSICS_DT,
        bossLevel.worldWidth,
        bossLevel.planets,
        i * PHYSICS_DT,
        0
      );
      for (const orb of runtime.plasmaOrbs) {
        seenPatterns.add(orb.pattern);
      }
    }
    expect(runtime.shockwaves.length).toBeGreaterThan(0);
    expect(runtime.plasmaOrbs.length).toBeGreaterThan(0);
    expect(seenPatterns.size).toBe(4);

    // Fire 5 attacking launchpad orbs into Boss to crack shell -> Phase 2
    let enteredPhase2 = false;
    for (let k = 1; k <= 5; k++) {
      spawnBossPadOrb(runtime, pads[k]);
    }
    for (let i = 0; i < 400; i++) {
      const res = stepBossRuntime(
        boss,
        runtime,
        pads[5],
        PHYSICS_DT,
        bossLevel.worldWidth,
        bossLevel.planets,
        i * PHYSICS_DT,
        3625
      );
      if (res.enteredPhase2) enteredPhase2 = true;
    }
    expect(enteredPhase2).toBe(true);
    expect(runtime.phase).toBe(2);
    expect(runtime.shellHp).toBe(0);

    // Phase 2 fires indirect & omnidirectional lasers in all directions
    runtime.plasmaOrbs = [];
    const p2Patterns = new Set<string>();
    let sawRight = false;
    let sawLeft = false;
    let sawUp = false;
    let sawDown = false;
    for (let i = 0; i < 1000; i++) {
      stepBossRuntime(
        boss,
        runtime,
        pads[5],
        PHYSICS_DT,
        bossLevel.worldWidth,
        bossLevel.planets,
        i * PHYSICS_DT,
        3625
      );
      for (const orb of runtime.plasmaOrbs) {
        p2Patterns.add(orb.pattern);
        if (orb.vx > 20) sawRight = true;
        if (orb.vx < -20) sawLeft = true;
        if (orb.vy > 20) sawDown = true;
        if (orb.vy < -20) sawUp = true;
      }
    }
    expect(p2Patterns.size).toBe(4);
    expect(sawRight && sawLeft && sawUp && sawDown).toBe(true);

    // Phase 2: hitting forward left breach triggers hit_boss_weakspot
    const breachProbe: ProbeState = {
      pos: { x: runtime.x - boss.hullRadius * 0.65, y: runtime.y },
      vel: { x: 100, y: 0 },
      radius: PROBE_RADIUS,
      launched: true,
      trail: [],
    };
    expect(
      stepProbePhysics(breachProbe, bossLevel, 0, new Set(), runtime).some(
        (o) => o.type === 'hit_boss_weakspot'
      )
    ).toBe(true);

    // Phase 2: hitting unbroken back armor triggers crash_boss_hull
    const backArmorProbe: ProbeState = {
      pos: { x: runtime.x + boss.hullRadius * 0.85, y: runtime.y },
      vel: { x: -100, y: 0 },
      radius: PROBE_RADIUS,
      launched: true,
      trail: [],
    };
    expect(
      stepProbePhysics(backArmorProbe, bossLevel, 0, new Set(), runtime).some(
        (o) => o.type === 'crash_boss_hull'
      )
    ).toBe(true);
  });

  it('generates continuous parallax Endless stretches with 1-shot 3-star paths', () => {
    for (const seed of [4242, 7777, 1337]) {
      let world = createEndlessWorld(seed);
      expect(world.isEndless).toBe(true);
      expect(findHumanPlayableRiskyPath(world, true), `seed ${seed} pad 0`).not.toBeNull();

      for (let pad = 1; pad <= 6; pad++) {
        const prevTarget = world.target!;
        world = advanceEndlessWorld(world, pad, seed);
        expect(world.spawn.x).toBe(prevTarget.x);
        expect(world.spawn.y).toBe(prevTarget.y);
        expect(world.target!.x).toBeGreaterThan(world.spawn.x + 700);
        expect(
          findHumanPlayableRiskyPath(world, true),
          `seed ${seed} pad ${pad}`
        ).not.toBeNull();
      }
    }
  });

  it('verifies all 11 multi-stage Hardcore levels and spread 3-star paths', () => {
    const expectedPadCounts: Record<number, number> = {
      1: 3,
      2: 3,
      3: 3,
      4: 4,
      5: 4,
      6: 4,
      7: 5,
      8: 5,
      9: 5,
      10: 6,
      11: 6,
    };

    for (let i = 0; i < 11; i++) {
      const lvl = HARDCORE_LEVELS[i];
      const pads = lvl.launchpads;
      expect(pads?.length, `HC ${lvl.id} launchpad count`).toBe(
        expectedPadCounts[lvl.id]
      );
      expect(lvl.stars.length, `HC ${lvl.id} star count`).toBe(3);

      const collectibleStarIds = new Set<string>();
      const stagesWithStars = new Set<number>();

      for (let s = 0; s < pads!.length - 1; s++) {
        const stageStars = lvl.stars.filter(
          (st) => st.x >= pads![s].x && st.x <= pads![s + 1].x
        );
        const stretch: LevelDef = {
          ...lvl,
          spawn: pads![s],
          stars: stageStars,
          target: {
            x: pads![s + 1].x,
            y: pads![s + 1].y,
            radius: lvl.target!.radius,
          },
          bounds: {
            minX: pads![s].x - 280,
            maxX: pads![s + 1].x + 280,
            minY: -220,
            maxY: lvl.worldHeight + 220,
          },
        };

        let solvedStage = false;
        let solvedWithStageStars = false;

        for (let frac = 0.54; frac <= 0.96; frac += 0.03) {
          for (let angle = -0.96; angle <= 0.96; angle += 0.028) {
            const run = simulateShot(stretch, frac, angle, 0);
            if (!run.won || !run.inView || run.minClearance < 11) continue;
            const n1 = simulateShot(stretch, frac, angle - 0.008, 0);
            const n2 = simulateShot(stretch, frac, angle + 0.008, 0);
            if (!n1.won || !n2.won) continue;

            solvedStage = true;
            if (run.stars === stageStars.length) {
              solvedWithStageStars = true;
              for (const st of stageStars) {
                collectibleStarIds.add(st.id);
              }
              if (stageStars.length > 0) {
                stagesWithStars.add(s);
              }
              break;
            }
          }
          if (solvedWithStageStars) break;
        }

        expect(solvedStage, `HC ${lvl.id} stage ${s} playable path`).toBe(true);
        expect(
          solvedWithStageStars,
          `HC ${lvl.id} stage ${s} star collection`
        ).toBe(true);
      }

      expect(collectibleStarIds.size, `HC ${lvl.id} total stars`).toBe(3);
      expect(
        stagesWithStars.size,
        `HC ${lvl.id} stars spread across stages`
      ).toBeGreaterThanOrEqual(2);
    }
  });

  it('verifies Hardcore Level 12 Boss 2-phase 6-pad gauntlet and stars', () => {
    const bossLevel = HARDCORE_LEVELS[11];
    expect(bossLevel.planets.length).toBe(14);
    expect(bossLevel.launchpads?.length).toBe(6);
    expect(bossLevel.boss?.maxHp).toBe(5);
    expect(bossLevel.boss?.shellLayers).toBe(5);

    const boss = bossLevel.boss!;
    const pads = bossLevel.launchpads!;
    const stretchPaths: Vec2[][] = [];

    for (let i = 0; i < pads.length - 1; i++) {
      const stretch: LevelDef = {
        ...bossLevel,
        spawn: pads[i],
        target: { x: pads[i + 1].x, y: pads[i + 1].y, radius: 34 },
        bounds: {
          minX: pads[i].x - 280,
          maxX: pads[i + 1].x + 280,
          minY: -220,
          maxY: bossLevel.worldHeight + 220,
        },
      };
      const run = findHumanPlayableRiskyPath(stretch, false);
      expect(run, `HC Boss stretch ${i}->${i + 1}`).not.toBeNull();
      if (run) stretchPaths.push(run.path);
    }

    const finalStretch: LevelDef = {
      ...bossLevel,
      spawn: pads[5],
      target: { x: boss.x, y: boss.y, radius: boss.hullRadius },
      boss: undefined,
      bounds: {
        minX: pads[5].x - 280,
        maxX: bossLevel.worldWidth + 240,
        minY: -220,
        maxY: bossLevel.worldHeight + 220,
      },
    };
    const finalRun = findHumanPlayableRiskyPath(finalStretch, false);
    expect(finalRun).not.toBeNull();

    const phase1Points = stretchPaths.flat();
    const unreachableStars: string[] = [];
    for (const star of bossLevel.stars) {
      if (star.x >= pads[5].x) {
        unreachableStars.push(star.id);
        continue;
      }
      const minD = Math.min(...phase1Points.map((pt) => dist(pt, star)));
      if (minD > star.radius + PROBE_RADIUS + 4) {
        unreachableStars.push(star.id);
      }
    }
    if (unreachableStars.length > 0 && stretchPaths.length >= 5) {
      const p0 = stretchPaths[0][Math.floor(stretchPaths[0].length * 0.52)];
      const p2 = stretchPaths[2][Math.floor(stretchPaths[2].length * 0.52)];
      const p4 = stretchPaths[4][Math.floor(stretchPaths[4].length * 0.52)];
      console.log(
        'SUGGEST_HC_BOSS_STARS:',
        JSON.stringify([
          { x: Math.round(p0.x), y: Math.round(p0.y) },
          { x: Math.round(p2.x), y: Math.round(p2.y) },
          { x: Math.round(p4.x), y: Math.round(p4.y) },
        ])
      );
    }
    expect(unreachableStars).toEqual([]);
  });
});
