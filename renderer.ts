import { getPlanetPosition } from './physics';
import type {
  BossRuntimeState,
  LevelDef,
  PlanetDef,
  ProbeState,
  Vec2,
} from './types';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface CameraTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  camX: number;
}

export interface RenderContextState {
  level: LevelDef;
  probe: ProbeState;
  timeSec: number;
  isDragging: boolean;
  dragLaunchVel: Vec2 | null;
  touchPullScreen?: { origin: Vec2; current: Vec2; maxPullPx: number } | null;
  previewPoints: Vec2[];
  ghostTrail: Vec2[];
  collectedStarIds: Set<string>;
  bossRuntime?: BossRuntimeState;
  particles: Particle[];
  overviewMode: boolean;
  cameraX: number;
  phaseFlash?: { text: string; alpha: number };
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  alpha: number;
  depth: number;
}

const BG_STARS: BgStar[] = Array.from({ length: 190 }, (_, i) => {
  const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  const s2 = Math.sin(i * 269.5 + 183.3) * 28461.1234;
  const s3 = Math.sin(i * 419.2 + 71.9) * 19283.7712;
  const layer = i % 3;
  return {
    x: s1 - Math.floor(s1),
    y: s2 - Math.floor(s2),
    r: (0.7 + (s3 - Math.floor(s3)) * 1.4) * (0.8 + layer * 0.28),
    alpha: 0.22 + layer * 0.14 + ((s1 + s2) - Math.floor(s1 + s2)) * 0.35,
    depth: layer === 0 ? 0.1 : layer === 1 ? 0.25 : 0.48,
  };
});

export function isCompactPortraitViewport(
  canvasWidth: number,
  canvasHeight: number
): boolean {
  return canvasWidth < canvasHeight && canvasWidth <= 700;
}

export function getViewportViewWidth(
  canvasWidth: number,
  canvasHeight: number,
  level: LevelDef,
  overviewMode: boolean
): number {
  if (overviewMode) {
    return level.worldWidth;
  }
  if (isCompactPortraitViewport(canvasWidth, canvasHeight) && !level.boss) {
    return Math.min(level.worldWidth, 740);
  }
  const isPadChain = Boolean(
    level.isEndless || (level.launchpads && level.launchpads.length > 1)
  );
  if (isPadChain) {
    return 1280;
  }
  return level.worldWidth > 1400 ? 1360 : level.worldWidth;
}

export function computeCameraTransform(
  canvasWidth: number,
  canvasHeight: number,
  level: LevelDef,
  overviewMode: boolean,
  cameraX: number
): CameraTransform {
  const viewWidth = getViewportViewWidth(
    canvasWidth,
    canvasHeight,
    level,
    overviewMode
  );
  const viewHeight = level.worldHeight;
  const scale = Math.min(canvasWidth / viewWidth, canvasHeight / viewHeight);
  const offsetX = (canvasWidth - viewWidth * scale) / 2;
  const offsetY = (canvasHeight - viewHeight * scale) / 2;
  const maxCamX = Math.max(0, level.worldWidth - viewWidth);
  const clampedCamX = overviewMode ? 0 : Math.max(0, Math.min(maxCamX, cameraX));
  return { scale, offsetX, offsetY, camX: clampedCamX };
}

export function screenToWorld(
  screenPos: Vec2,
  transform: CameraTransform
): Vec2 {
  return {
    x: (screenPos.x - transform.offsetX) / transform.scale + transform.camX,
    y: (screenPos.y - transform.offsetY) / transform.scale,
  };
}

export function worldToScreen(
  worldPos: Vec2,
  transform: CameraTransform
): Vec2 {
  return {
    x: (worldPos.x - transform.camX) * transform.scale + transform.offsetX,
    y: worldPos.y * transform.scale + transform.offsetY,
  };
}

export function renderSpaceBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  camX = 0
): void {
  const bg = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    40,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.75
  );
  bg.addColorStop(0, '#0d1532');
  bg.addColorStop(0.55, '#070b1e');
  bg.addColorStop(1, '#03050d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  for (const star of BG_STARS) {
    const px = ((star.x * 2400 - camX * star.depth) % width + width) % width;
    const py = star.y * height;
    const twinkle = 0.75 + 0.25 * Math.sin(timeSec * 2 + star.x * 20);
    ctx.fillStyle = `rgba(215, 234, 255, ${(star.alpha * twinkle).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(px, py, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderContextState
): CameraTransform {
  const { level, probe, timeSec } = state;

  const transform = computeCameraTransform(
    width,
    height,
    level,
    state.overviewMode,
    state.cameraX
  );
  const mobileBoost =
    transform.scale < 0.68
      ? Math.min(1.45, 0.74 / Math.max(0.34, transform.scale))
      : 1;

  renderSpaceBackdrop(ctx, width, height, timeSec, transform.camX);

  ctx.save();
  ctx.translate(transform.offsetX, transform.offsetY);
  ctx.scale(transform.scale, transform.scale);
  ctx.translate(-transform.camX, 0);

  // World boundary frame (rails for Endless, box for Campaign)
  ctx.strokeStyle = 'rgba(94, 219, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 10]);
  if (level.isEndless) {
    ctx.beginPath();
    ctx.moveTo(transform.camX - 100, 0);
    ctx.lineTo(transform.camX + 1500, 0);
    ctx.moveTo(transform.camX - 100, level.worldHeight);
    ctx.lineTo(transform.camX + 1500, level.worldHeight);
    ctx.stroke();
  } else {
    ctx.strokeRect(0, 0, level.worldWidth, level.worldHeight);
  }
  ctx.setLineDash([]);

  // Moon orbit paths (behind planets)
  for (const planet of level.planets) {
    if (planet.kind === 'moon' && planet.parentId) {
      const parent = level.planets.find((p) => p.id === planet.parentId);
      if (parent) {
        const pPos = getPlanetPosition(parent, level.planets, timeSec);
        ctx.strokeStyle = 'rgba(130, 210, 255, 0.18)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(pPos.x, pPos.y, planet.orbitRadius ?? 70, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  // Last-shot ghost trail
  if (state.ghostTrail.length > 1) {
    ctx.strokeStyle = 'rgba(165, 195, 235, 0.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(state.ghostTrail[0].x, state.ghostTrail[0].y);
    for (let i = 1; i < state.ghostTrail.length; i++) {
      ctx.lineTo(state.ghostTrail[i].x, state.ghostTrail[i].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Planets & cosmic bodies
  for (const planet of level.planets) {
    drawPlanet(ctx, planet, level.planets, timeSec);
  }

  // Past launchpads in continuous Endless mode
  if (level.pastLaunchpads) {
    for (const pad of level.pastLaunchpads) {
      ctx.strokeStyle = 'rgba(127, 149, 189, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pad.x, pad.y, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Target portal (or next Target Launchpad in Endless / multi-pad Gauntlet)
  if (level.target) {
    const lastPad = level.launchpads?.[level.launchpads.length - 1];
    const isFinalMultiPadPortal = Boolean(
      !level.boss &&
        lastPad &&
        Math.abs(level.target.x - lastPad.x) < 1 &&
        Math.abs(level.target.y - lastPad.y) < 1
    );
    if ((level.isEndless || level.launchpads) && !isFinalMultiPadPortal) {
      drawEndlessTargetPad(
        ctx,
        level.target.x,
        level.target.y,
        level.target.radius,
        timeSec,
        Boolean(level.boss)
      );
    } else {
      drawTargetPortal(ctx, level.target.x, level.target.y, level.target.radius, timeSec);
    }
  }

  // Alien Final Boss
  if (level.boss && state.bossRuntime) {
    drawBoss(ctx, level, state.bossRuntime, timeSec);
  }

  // Collectible Stars
  const starVisualScale = Math.min(1.28, mobileBoost);
  for (const star of level.stars) {
    if (!state.collectedStarIds.has(star.id)) {
      drawStarPickup(ctx, star.x, star.y, star.radius * starVisualScale, timeSec);
    }
  }

  // Launchpad (or Free-Drift marker)
  drawSpawnMarker(ctx, level.spawn, level.freeFloating, timeSec);

  // Trajectory preview (~1.5s fading curve)
  if (state.previewPoints.length > 1) {
    for (let i = 1; i < state.previewPoints.length; i++) {
      const t = i / state.previewPoints.length;
      const alpha = Math.max(0.08, (1 - t) * 0.92);
      ctx.strokeStyle = `rgba(94, 219, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = (2.6 - t * 1.1) * mobileBoost;
      ctx.beginPath();
      ctx.moveTo(state.previewPoints[i - 1].x, state.previewPoints[i - 1].y);
      ctx.lineTo(state.previewPoints[i].x, state.previewPoints[i].y);
      ctx.stroke();
    }
  }

  // Active slingshot drag indicator
  if (state.isDragging && state.dragLaunchVel) {
    const speed = Math.hypot(state.dragLaunchVel.x, state.dragLaunchVel.y);
    const ratio = Math.min(1, speed / level.maxLaunchSpeed);
    const pullVisualDist = ratio * 130;
    const angle = Math.atan2(state.dragLaunchVel.y, state.dragLaunchVel.x);
    const handleX = probe.pos.x - Math.cos(angle) * pullVisualDist;
    const handleY = probe.pos.y - Math.sin(angle) * pullVisualDist;

    // Max power ring
    ctx.strokeStyle = 'rgba(94, 219, 255, 0.24)';
    ctx.lineWidth = 1.4 * mobileBoost;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(probe.pos.x, probe.pos.y, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Elastic slingshot cord
    ctx.strokeStyle = ratio > 0.85 ? '#ffd166' : '#5edbff';
    ctx.lineWidth = 2.5 * mobileBoost;
    ctx.beginPath();
    ctx.moveTo(handleX, handleY);
    ctx.lineTo(probe.pos.x, probe.pos.y);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(handleX, handleY, 5 * mobileBoost, 0, Math.PI * 2);
    ctx.fill();

    // Power % readout (positioned above the probe so touch thumbs don't cover it)
    const powerY = probe.pos.y > 76 ? probe.pos.y - 34 : probe.pos.y + 42;
    ctx.fillStyle = '#edf4ff';
    ctx.font = `bold ${Math.round(12 * mobileBoost)}px 'Orbitron', monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(ratio * 100)}%`, probe.pos.x, powerY);
  }

  // Probe live ribbon trail
  if (probe.trail.length > 1) {
    for (let i = 1; i < probe.trail.length; i++) {
      const alpha = (i / probe.trail.length) * 0.78;
      ctx.strokeStyle = `rgba(94, 219, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = (1.5 + (i / probe.trail.length) * 2.5) * mobileBoost;
      ctx.beginPath();
      ctx.moveTo(probe.trail[i - 1].x, probe.trail[i - 1].y);
      ctx.lineTo(probe.trail[i].x, probe.trail[i].y);
      ctx.stroke();
    }
  }

  // Probe spacecraft
  drawProbe(
    ctx,
    probe,
    state.isDragging ? state.dragLaunchVel : null,
    !probe.launched,
    timeSec,
    mobileBoost
  );

  // Subtle target reticle ring around unlaunched probe on compact mobile screens
  if (!probe.launched && !state.isDragging && transform.scale < 0.72) {
    const pulse = 0.28 + 0.18 * Math.sin(timeSec * 3.8);
    ctx.strokeStyle = `rgba(94, 219, 255, ${pulse.toFixed(3)})`;
    ctx.lineWidth = 2 * mobileBoost;
    ctx.beginPath();
    ctx.arc(probe.pos.x, probe.pos.y, (probe.radius + 13) * mobileBoost, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle first-level drag cue (vanishes on first drag/shot)
  if (
    level.id === 1 &&
    !level.isEndless &&
    !probe.launched &&
    !state.isDragging &&
    state.ghostTrail.length === 0
  ) {
    const cueAlpha = 0.55 + 0.35 * Math.sin(timeSec * 3.5);
    ctx.fillStyle = `rgba(94, 219, 255, ${cueAlpha.toFixed(3)})`;
    ctx.font = `bold ${Math.round(12 * mobileBoost)}px 'Orbitron', monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('DRAG TO AIM', probe.pos.x, probe.pos.y + 48 * mobileBoost);
  }

  // Particles
  for (const p of state.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.restore();

  // Tactile screen-space thumb joystick guide while dragging on touch
  if (state.isDragging && state.touchPullScreen) {
    const { origin, current, maxPullPx } = state.touchPullScreen;
    const dx = current.x - origin.x;
    const dy = current.y - origin.y;
    const distPx = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxPullPx, distPx);
    const nx = distPx > 0.001 ? dx / distPx : 0;
    const ny = distPx > 0.001 ? dy / distPx : 0;
    const knobX = origin.x + nx * clampedDist;
    const knobY = origin.y + ny * clampedDist;

    ctx.save();
    ctx.strokeStyle = 'rgba(94, 219, 255, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, maxPullPx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(94, 219, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.lineTo(knobX, knobY);
    ctx.stroke();

    ctx.fillStyle = 'rgba(94, 219, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(knobX, knobY, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Boss Phase 2 flash banner
  if (state.phaseFlash && state.phaseFlash.alpha > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(78, 245, 156, ${state.phaseFlash.alpha.toFixed(3)})`;
    ctx.font = "900 22px 'Orbitron', monospace";
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(78, 245, 156, 0.6)';
    ctx.shadowBlur = 16;
    ctx.fillText(state.phaseFlash.text, width / 2, 92);
    ctx.restore();
  }

  // Off-screen probe indicator (when swinging in generous margin)
  drawOffscreenIndicator(ctx, width, height, probe.pos, transform);

  return transform;
}

function drawPlanet(
  ctx: CanvasRenderingContext2D,
  planet: PlanetDef,
  allPlanets: PlanetDef[],
  timeSec: number
): void {
  const pos = getPlanetPosition(planet, allPlanets, timeSec);

  // Concentric gravity well rings
  const ringCount = planet.kind === 'blackhole' ? 4 : 3;
  const maxFieldR =
    planet.radius +
    Math.min(135, Math.abs(planet.gravity) * 48);

  for (let i = 1; i <= ringCount; i++) {
    const frac = i / ringCount;
    const r = planet.radius + (maxFieldR - planet.radius) * frac;
    const pulse = planet.kind === 'repulsor' ? ((timeSec * 0.8 + frac) % 1) : 1 - frac * 0.6;
    const alpha = (0.16 * (1 - frac * 0.55) + 0.04 * Math.sin(timeSec * 2 + i)).toFixed(3);

    if (planet.kind === 'repulsor') {
      ctx.strokeStyle = `rgba(255, 92, 168, ${alpha})`;
      ctx.setLineDash([6, 8]);
    } else if (planet.kind === 'blackhole') {
      ctx.strokeStyle = `rgba(169, 112, 255, ${alpha})`;
    } else if (planet.kind === 'dense') {
      ctx.strokeStyle = `rgba(110, 255, 232, ${alpha})`;
    } else {
      ctx.strokeStyle = `rgba(94, 219, 255, ${alpha})`;
    }
    ctx.lineWidth = planet.kind === 'repulsor' ? 1.4 : 1.1 + pulse * 0.2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Planet body
  if (planet.kind === 'blackhole') {
    const halo = ctx.createRadialGradient(
      pos.x,
      pos.y,
      planet.radius * 0.5,
      pos.x,
      pos.y,
      planet.radius * 1.9
    );
    halo.addColorStop(0, 'rgba(169, 112, 255, 0.75)');
    halo.addColorStop(0.55, 'rgba(110, 48, 225, 0.25)');
    halo.addColorStop(1, 'rgba(110, 48, 225, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, planet.radius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#03020a';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, planet.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#c49bff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, planet.radius, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  const grad = ctx.createRadialGradient(
    pos.x - planet.radius * 0.3,
    pos.y - planet.radius * 0.3,
    planet.radius * 0.15,
    pos.x,
    pos.y,
    planet.radius
  );

  if (planet.kind === 'repulsor') {
    grad.addColorStop(0, '#ffc2e2');
    grad.addColorStop(0.55, '#ff4d94');
    grad.addColorStop(1, '#7a1246');
  } else if (planet.kind === 'dense') {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, '#72fff0');
    grad.addColorStop(1, '#117a8b');
  } else if (planet.kind === 'moon') {
    grad.addColorStop(0, '#eef7ff');
    grad.addColorStop(0.6, '#7ba4d9');
    grad.addColorStop(1, '#263c66');
  } else {
    grad.addColorStop(0, '#a3e8ff');
    grad.addColorStop(0.5, '#3278d9');
    grad.addColorStop(1, '#102657');
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, planet.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle =
    planet.kind === 'repulsor'
      ? 'rgba(255, 140, 200, 0.7)'
      : planet.kind === 'dense'
      ? 'rgba(180, 255, 248, 0.85)'
      : 'rgba(130, 220, 255, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function drawEndlessTargetPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  timeSec: number,
  hasAttackOrb = false
): void {
  const glow = ctx.createRadialGradient(x, y, 4, x, y, radius * 1.7);
  glow.addColorStop(0, 'rgba(78, 245, 156, 0.45)');
  glow.addColorStop(0.65, 'rgba(94, 219, 255, 0.16)');
  glow.addColorStop(1, 'rgba(94, 219, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Outer docking ring
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(timeSec * 0.9);
  ctx.strokeStyle = '#4ef59c';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Inner launchpad dock
  ctx.strokeStyle = '#5edbff';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x, y, 17, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(78, 245, 156, 0.25)';
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fill();

  if (hasAttackOrb) {
    const bobY = y - 22 + Math.sin(timeSec * 4.5) * 3;
    const orbGlow = ctx.createRadialGradient(x, bobY, 1, x, bobY, 14);
    orbGlow.addColorStop(0, '#ffffff');
    orbGlow.addColorStop(0.45, '#ffd166');
    orbGlow.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = orbGlow;
    ctx.beginPath();
    ctx.arc(x, bobY, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff5cc';
    ctx.beginPath();
    ctx.arc(x, bobY, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#4ef59c';
  ctx.font = "bold 10px 'Orbitron', monospace";
  ctx.textAlign = 'center';
  ctx.fillText('PAD', x, y + radius + 16);
}

function drawTargetPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  timeSec: number
): void {
  const glow = ctx.createRadialGradient(x, y, 4, x, y, radius * 1.8);
  glow.addColorStop(0, 'rgba(78, 245, 156, 0.55)');
  glow.addColorStop(0.6, 'rgba(94, 219, 255, 0.18)');
  glow.addColorStop(1, 'rgba(94, 219, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(timeSec * 1.4);
  ctx.strokeStyle = '#4ef59c';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(-timeSec * 2.6);
  ctx.strokeStyle = '#5edbff';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.65, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.fillStyle = '#b9ffe0';
  ctx.beginPath();
  ctx.arc(x, y, 6 + Math.sin(timeSec * 5) * 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawStarPickup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  timeSec: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(timeSec * 1.1);

  const pulse = 1 + 0.08 * Math.sin(timeSec * 4 + x);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = 'rgba(255, 209, 102, 0.2)';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#fff5cc';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.42;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSpawnMarker(
  ctx: CanvasRenderingContext2D,
  spawn: Vec2,
  freeFloating: boolean,
  timeSec: number
): void {
  if (freeFloating) {
    ctx.save();
    ctx.translate(spawn.x, spawn.y);
    ctx.rotate(timeSec * 0.5);
    ctx.strokeStyle = 'rgba(255, 130, 160, 0.35)';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  ctx.strokeStyle = 'rgba(94, 219, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(spawn.x, spawn.y, 17, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(94, 219, 255, 0.16)';
  ctx.beginPath();
  ctx.arc(spawn.x, spawn.y, 13, 0, Math.PI * 2);
  ctx.fill();
}

function drawProbe(
  ctx: CanvasRenderingContext2D,
  probe: ProbeState,
  aimVel: Vec2 | null,
  showGrabHalo: boolean,
  timeSec: number,
  visualScale = 1
): void {
  if (showGrabHalo) {
    const pulse = (24 + Math.sin(timeSec * 4) * 3) * visualScale;
    ctx.strokeStyle = 'rgba(94, 219, 255, 0.3)';
    ctx.lineWidth = 1.4 * visualScale;
    ctx.beginPath();
    ctx.arc(probe.pos.x, probe.pos.y, pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  let angle = 0;
  if (aimVel && Math.hypot(aimVel.x, aimVel.y) > 8) {
    angle = Math.atan2(aimVel.y, aimVel.x);
  } else if (Math.hypot(probe.vel.x, probe.vel.y) > 8) {
    angle = Math.atan2(probe.vel.y, probe.vel.x);
  }

  ctx.save();
  ctx.translate(probe.pos.x, probe.pos.y);
  ctx.rotate(angle);
  if (visualScale !== 1) {
    ctx.scale(visualScale, visualScale);
  }

  // Glow
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
  glow.addColorStop(0, 'rgba(94, 219, 255, 0.75)');
  glow.addColorStop(1, 'rgba(94, 219, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();

  // Sleek delta spacecraft
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#5edbff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawBoss(
  ctx: CanvasRenderingContext2D,
  level: LevelDef,
  runtime: BossRuntimeState,
  timeSec: number
): void {
  const boss = level.boss;
  if (!boss) return;

  const bx = runtime.x;
  const by = runtime.y;

  // Shockwaves
  for (const wave of runtime.shockwaves) {
    const alpha = Math.max(0.08, 1 - wave.radius / wave.maxRadius) * 0.65;
    ctx.strokeStyle = `rgba(255, 102, 128, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Launchpad attacking orbs homing into Boss
  for (const padOrb of runtime.padOrbs) {
    if (padOrb.trail.length > 1) {
      for (let tIdx = 1; tIdx < padOrb.trail.length; tIdx++) {
        const alpha = (tIdx / padOrb.trail.length) * 0.85;
        ctx.strokeStyle = `rgba(255, 209, 102, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2 + (tIdx / padOrb.trail.length) * 4;
        ctx.beginPath();
        ctx.moveTo(padOrb.trail[tIdx - 1].x, padOrb.trail[tIdx - 1].y);
        ctx.lineTo(padOrb.trail[tIdx].x, padOrb.trail[tIdx].y);
        ctx.stroke();
      }
    }

    const orbGlow = ctx.createRadialGradient(padOrb.x, padOrb.y, 2, padOrb.x, padOrb.y, 18);
    orbGlow.addColorStop(0, '#ffffff');
    orbGlow.addColorStop(0.45, '#ffd166');
    orbGlow.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = orbGlow;
    ctx.beginPath();
    ctx.arc(padOrb.x, padOrb.y, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  if (runtime.phase === 1) {
    // Intact armored outer shell (cracks progressively as shellHp drops)
    const hullGrad = ctx.createRadialGradient(
      bx - 14,
      by - 14,
      8,
      bx,
      by,
      boss.hullRadius
    );
    if (runtime.hitFlash > 0) {
      hullGrad.addColorStop(0, '#ffffff');
      hullGrad.addColorStop(1, '#ffd166');
    } else {
      hullGrad.addColorStop(0, '#ff7597');
      hullGrad.addColorStop(0.5, '#7c1438');
      hullGrad.addColorStop(1, '#290617');
    }

    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.arc(bx, by, boss.hullRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ff4d6d';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 5 outer shell armor segments (cracked ones glow orange/gold)
    const crackedCount = runtime.maxShellHp - runtime.shellHp;
    ctx.save();
    ctx.translate(bx, by);
    for (let i = 0; i < runtime.maxShellHp; i++) {
      const a0 = -Math.PI + (i * Math.PI * 2) / runtime.maxShellHp;
      const a1 = a0 + (Math.PI * 2) / runtime.maxShellHp - 0.12;
      const isCracked = i < crackedCount;
      ctx.strokeStyle = isCracked ? '#ffd166' : 'rgba(255, 180, 200, 0.55)';
      ctx.lineWidth = isCracked ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, boss.hullRadius + 6, a0, a1);
      ctx.stroke();

      if (isCracked) {
        const midA = (a0 + a1) / 2;
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(midA) * (boss.hullRadius - 2), Math.sin(midA) * (boss.hullRadius - 2));
        ctx.lineTo(Math.cos(midA + 0.14) * (boss.hullRadius * 0.55), Math.sin(midA + 0.14) * (boss.hullRadius * 0.55));
        ctx.lineTo(Math.cos(midA - 0.08) * (boss.hullRadius * 0.28), Math.sin(midA - 0.08) * (boss.hullRadius * 0.28));
        ctx.stroke();
      }
    }
    ctx.restore();
  } else {
    // Phase 2: Outer shell cracked wide open on the left side, exposing glowing alien core!
    const coreGlow = ctx.createRadialGradient(
      bx,
      by,
      4,
      bx,
      by,
      boss.hullRadius * 1.15
    );
    if (runtime.hitFlash > 0) {
      coreGlow.addColorStop(0, '#ffffff');
      coreGlow.addColorStop(0.6, '#fff099');
      coreGlow.addColorStop(1, 'rgba(78, 245, 156, 0)');
    } else {
      coreGlow.addColorStop(0, '#e6fff2');
      coreGlow.addColorStop(0.45, '#4ef59c');
      coreGlow.addColorStop(0.85, 'rgba(78, 245, 156, 0.35)');
      coreGlow.addColorStop(1, 'rgba(78, 245, 156, 0)');
    }

    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(bx, by, boss.hullRadius * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Inner pulsing core orb
    const pulseR = boss.hullRadius * (0.56 + 0.05 * Math.sin(timeSec * 7));
    ctx.fillStyle = runtime.hitFlash > 0 ? '#ffffff' : '#4ef59c';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bx, by, pulseR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Remaining unbroken side/back outer shell armor (wraps from bottom-left around right to top-left)
    const startAngle = Math.PI + boss.breachHalfAngle;
    const endAngle = Math.PI - boss.breachHalfAngle;
    ctx.fillStyle = 'rgba(110, 14, 48, 0.92)';
    ctx.strokeStyle = '#ff4d6d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(bx, by, boss.hullRadius, startAngle, endAngle, false);
    ctx.arc(bx, by, boss.hullRadius * 0.68, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing fracture edges on the open breach
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    for (const edgeAngle of [startAngle, endAngle]) {
      ctx.beginPath();
      ctx.moveTo(
        bx + Math.cos(edgeAngle) * (boss.hullRadius * 0.68),
        by + Math.sin(edgeAngle) * (boss.hullRadius * 0.68)
      );
      ctx.lineTo(
        bx + Math.cos(edgeAngle) * boss.hullRadius,
        by + Math.sin(edgeAngle) * boss.hullRadius
      );
      ctx.stroke();
    }

    // Subtle target indicator pointing into the exposed core crack
    const pulseOffset = 6 * Math.sin(timeSec * 5);
    ctx.strokeStyle = 'rgba(78, 245, 156, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, boss.hullRadius + 8 + pulseOffset * 0.3, Math.PI - boss.breachHalfAngle * 0.7, Math.PI + boss.breachHalfAngle * 0.7);
    ctx.stroke();
  }

  // Star Wars–style blaster laser bolts (Red & Purple)
  for (const laser of runtime.plasmaOrbs) {
    const isPurple = laser.pattern === 'wave' || laser.pattern === 'gravity';
    const boltRgb = isPurple ? '184, 92, 255' : '255, 42, 60';

    if (laser.trail.length > 1) {
      for (let tIdx = 1; tIdx < laser.trail.length; tIdx++) {
        const alpha = (tIdx / laser.trail.length) * 0.3;
        ctx.strokeStyle = `rgba(${boltRgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.2 + (tIdx / laser.trail.length) * 1.8;
        ctx.beginPath();
        ctx.moveTo(laser.trail[tIdx - 1].x, laser.trail[tIdx - 1].y);
        ctx.lineTo(laser.trail[tIdx].x, laser.trail[tIdx].y);
        ctx.stroke();
      }
    }

    const halfLen = 19;
    const dx = Math.cos(laser.angle) * halfLen;
    const dy = Math.sin(laser.angle) * halfLen;
    const x1 = laser.x - dx;
    const y1 = laser.y - dy;
    const x2 = laser.x + dx;
    const y2 = laser.y + dy;

    ctx.save();
    ctx.lineCap = 'round';

    // Outer blaster glow aura
    ctx.strokeStyle = `rgba(${boltRgb}, 0.28)`;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Saturated laser outer beam
    ctx.strokeStyle = `rgb(${boltRgb})`;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // White-hot inner core
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.restore();
  }
}

function drawOffscreenIndicator(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  probeWorld: Vec2,
  transform: CameraTransform
): void {
  const screen = worldToScreen(probeWorld, transform);
  const pad = 26;
  if (
    screen.x >= 0 &&
    screen.x <= width &&
    screen.y >= 0 &&
    screen.y <= height
  ) {
    return;
  }

  const clampedX = Math.max(pad, Math.min(width - pad, screen.x));
  const clampedY = Math.max(pad + 48, Math.min(height - pad, screen.y));
  const angle = Math.atan2(screen.y - clampedY, screen.x - clampedX);

  ctx.save();
  ctx.translate(clampedX, clampedY);
  ctx.rotate(angle);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-7, -6);
  ctx.lineTo(-7, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
