import { SoundEngine } from './audio';
import { advanceEndlessWorld, createEndlessWorld } from './endless';
import {
  buildFirstTimeGuideHtml,
  buildObstacleGuideHtml,
  getUnseenObstaclesForLevel,
} from './guides';
import { HARDCORE_LEVELS } from './hardcoreLevels';
import { CAMPAIGN_LEVELS } from './levels';
import {
  createBossRuntime,
  dist,
  PHYSICS_DT,
  PROBE_RADIUS,
  simulateTrajectoryPreview,
  spawnBossPadOrb,
  stepBossRuntime,
  stepProbePhysics,
} from './physics';
import {
  CameraTransform,
  computeCameraTransform,
  getViewportViewWidth,
  isCompactPortraitViewport,
  Particle,
  renderFrame,
  renderSpaceBackdrop,
  screenToWorld,
  worldToScreen,
} from './renderer';
import { loadSaveData, writeSaveData } from './storage';
import type {
  BossRuntimeState,
  GameMode,
  LevelDef,
  ObstacleGuideKind,
  ProbeState,
  SaveData,
  Vec2,
} from './types';

type Phase = 'menu' | 'aiming' | 'flying' | 'paused' | 'modal';

const MAX_LAUNCHES = 5;
const GRAB_RADIUS = 58;
const MAX_PULL_DIST = 145;
const MIN_PULL_DIST = 12;

export class OrbitSlingshotGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sound: SoundEngine;
  private save: SaveData;

  private mode: GameMode = 'standard';
  private phase: Phase = 'menu';
  private pausedFromPhase: 'aiming' | 'flying' = 'aiming';
  private levelIndex = 0;
  private stagePadIndex = 0;
  private endlessPadsCleared = 0;
  private endlessTotalStars = 0;
  private endlessSeed = 4242;
  private currentLevel: LevelDef = CAMPAIGN_LEVELS[0];

  private launchesLeft = MAX_LAUNCHES;
  private speedMultiplier = 1;
  private overviewMode = false;
  private cameraX = 0;

  private probe: ProbeState = {
    pos: { x: 170, y: 360 },
    vel: { x: 0, y: 0 },
    radius: PROBE_RADIUS,
    launched: false,
    trail: [],
  };

  private collectedStarIds = new Set<string>();
  private bankedStarIds = new Set<string>();
  private bossRuntime: BossRuntimeState | undefined;

  private isDragging = false;
  private activePointerId: number | null = null;
  private dragOriginWorld: Vec2 | null = null;
  private touchPullScreen: { origin: Vec2; current: Vec2; maxPullPx: number } | null =
    null;
  private dragLaunchVel: Vec2 | null = null;
  private previewPoints: Vec2[] = [];
  private ghostTrail: Vec2[] = [];
  private activeAttemptTrail: Vec2[] = [];
  private lastTransform: CameraTransform | null = null;

  private particles: Particle[] = [];
  private phaseFlashTimer = 0;
  private phaseFlashText = '';
  private timeSec = 0;
  private physicsAccumulator = 0;
  private lastFrameMs = 0;
  private trailSampleCounter = 0;
  private previewUpdateCounter = 0;

  private hudEl = document.getElementById('hud')!;
  private hudModeEl = document.getElementById('hud-mode')!;
  private hudTitleEl = document.getElementById('hud-level-title')!;
  private hudProbesWrapEl = document.getElementById('hud-probes-wrap')!;
  private hudLaunchesEl = document.getElementById('hud-launches')!;
  private hudStarsEl = document.getElementById('hud-stars')!;
  private hudBossWrapEl = document.getElementById('hud-boss-hp-wrap')!;
  private hudBossHpEl = document.getElementById('hud-boss-hp')!;
  private btnOverviewEl = document.getElementById('btn-overview') as HTMLButtonElement;
  private btnSpeedEl = document.getElementById('btn-speed') as HTMLButtonElement;
  private btnAbortEl = document.getElementById('btn-abort') as HTMLButtonElement;
  private btnMuteEl = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnPauseEl = document.getElementById('btn-pause') as HTMLButtonElement;
  private overlayEl = document.getElementById('overlay')!;
  private overlayCardEl = document.getElementById('overlay-card')!;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not acquire 2D canvas context');
    this.ctx = context;

    this.save = loadSaveData();
    this.sound = new SoundEngine(this.save.muted);

    this.bindEvents();
    this.resizeCanvas();
    this.updateMuteButton();
    if (this.isPhoneDevice()) {
      this.showPhoneLandscapeSplash();
    } else {
      this.showTitleScreen();
    }
    this.sound.unlockAndStartAmbient();
    requestAnimationFrame((t) => this.loop(t));
  }

  private isPhoneDevice(): boolean {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const minDim = Math.min(window.innerWidth, window.innerHeight);
    const maxDim = Math.max(window.innerWidth, window.innerHeight);
    return coarse && minDim <= 520 && maxDim <= 960;
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.resizeCanvas());
    window.addEventListener('pointerdown', () => this.sound.unlockAndStartAmbient());
    window.addEventListener('touchstart', () => this.sound.unlockAndStartAmbient());
    window.addEventListener('click', () => this.sound.unlockAndStartAmbient());
    window.addEventListener('keydown', () => this.sound.unlockAndStartAmbient());

    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this.onPointerUp(e));

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.isDragging = false;
        this.activePointerId = null;
        this.dragOriginWorld = null;
        this.touchPullScreen = null;
        this.dragLaunchVel = null;
        this.previewPoints = [];
        this.sound.handleVisibilityChange(true);
        if (this.phase === 'aiming' || this.phase === 'flying') {
          this.openPauseMenu();
        }
      } else {
        this.sound.handleVisibilityChange(false);
      }
    });

    this.btnPauseEl.addEventListener('click', () => this.openPauseMenu());
    this.btnSpeedEl.addEventListener('click', () => this.toggleSpeed());
    this.btnAbortEl.addEventListener('click', () => this.abortLaunch());
    this.btnOverviewEl.addEventListener('click', () => this.toggleOverview());
    this.btnMuteEl.addEventListener('click', () => this.toggleMute());

    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (key === 'escape' || key === 'p') {
        if (this.phase === 'aiming' || this.phase === 'flying') {
          this.openPauseMenu();
        } else if (this.phase === 'paused') {
          this.resumeFromPause();
        }
        return;
      }
      if (this.phase === 'menu' || this.phase === 'modal' || this.phase === 'paused') return;
      if (key === 'f') this.toggleSpeed();
      else if (key === 'a' && this.phase === 'flying') this.abortLaunch();
      else if (key === 'o' && this.currentLevel.worldWidth > 1400 && !this.currentLevel.isEndless) {
        this.toggleOverview();
      } else if (key === 'm') this.toggleMute();
    });
  }

  private resizeCanvas(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.updateOverviewVisibility();
  }

  private updateOverviewVisibility(): void {
    const isPortraitPhone = isCompactPortraitViewport(
      window.innerWidth,
      window.innerHeight
    );
    this.btnOverviewEl.classList.toggle(
      'hidden',
      Boolean(this.currentLevel.isEndless) ||
        (this.currentLevel.worldWidth <= 1400 &&
          (!isPortraitPhone || Boolean(this.currentLevel.boss)))
    );
  }

  private getMaxTouchPullPx(): number {
    return Math.min(
      132,
      Math.max(96, Math.min(window.innerWidth, window.innerHeight) * 0.3)
    );
  }

  private toggleSpeed(): void {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    this.btnSpeedEl.textContent = `${this.speedMultiplier}X`;
    this.btnSpeedEl.classList.toggle('active', this.speedMultiplier === 2);
  }

  private toggleOverview(): void {
    this.overviewMode = !this.overviewMode;
    this.btnOverviewEl.classList.toggle('active', this.overviewMode);
  }

  private toggleMute(): void {
    const nextMuted = !this.sound.isMuted();
    this.sound.setMuted(nextMuted);
    this.save.muted = nextMuted;
    writeSaveData(this.save);
    this.updateMuteButton();
  }

  private updateMuteButton(): void {
    this.btnMuteEl.textContent = this.sound.isMuted() ? 'MUTE' : 'SFX';
  }

  private getCampaignLevels(mode: 'standard' | 'hardcore'): LevelDef[] {
    return mode === 'hardcore' ? HARDCORE_LEVELS : CAMPAIGN_LEVELS;
  }

  private startCampaignLevel(mode: 'standard' | 'hardcore', index: number): void {
    if (!this.save.introSeen) {
      this.showFirstTimeIntroScreen(() => this.beginCampaignLevel(mode, index));
      return;
    }
    this.beginCampaignLevel(mode, index);
  }

  private beginCampaignLevel(mode: 'standard' | 'hardcore', index: number): void {
    this.mode = mode;
    const levels = this.getCampaignLevels(mode);
    this.levelIndex = Math.max(0, Math.min(levels.length - 1, index));
    this.currentLevel = levels[this.levelIndex];
    this.resetLevelState();
  }

  private startEndlessRun(): void {
    if (!this.save.introSeen) {
      this.showFirstTimeIntroScreen(() => this.beginEndlessRun());
      return;
    }
    this.beginEndlessRun();
  }

  private beginEndlessRun(): void {
    this.mode = 'endless';
    this.endlessPadsCleared = 0;
    this.endlessTotalStars = 0;
    this.endlessSeed = Math.floor(Math.random() * 100000) + 1000;
    this.currentLevel = createEndlessWorld(this.endlessSeed);
    this.resetLevelState();
  }

  private createMultiPadStretchLevel(padIndex: number): LevelDef {
    const levels = this.getCampaignLevels(
      this.mode === 'hardcore' ? 'hardcore' : 'standard'
    );
    const base = levels[this.levelIndex];
    const pads = base.launchpads!;
    const spawn = pads[padIndex];
    const pastLaunchpads = pads.slice(0, padIndex);
    const isBoss = Boolean(base.boss);
    const isFinalBossCoreStretch = isBoss && padIndex >= pads.length - 1;
    const nextPad = isFinalBossCoreStretch ? null : pads[padIndex + 1];
    const targetRadius = base.target?.radius ?? 34;

    return {
      ...base,
      spawn: { ...spawn },
      pastLaunchpads,
      target: nextPad ? { x: nextPad.x, y: nextPad.y, radius: targetRadius } : undefined,
      bounds: {
        minX: spawn.x - 280,
        maxX: nextPad ? nextPad.x + 280 : base.worldWidth + 240,
        minY: -220,
        maxY: base.worldHeight + 220,
      },
    };
  }

  private getMaxLaunches(): number {
    return this.mode === 'hardcore' ? 1 : MAX_LAUNCHES;
  }

  private resetLevelState(): void {
    this.launchesLeft = this.getMaxLaunches();
    this.bankedStarIds.clear();
    this.ghostTrail = [];
    this.particles = [];
    this.phaseFlashTimer = 0;
    this.phaseFlashText = '';
    this.overviewMode = false;
    this.btnOverviewEl.classList.toggle('active', false);
    this.cameraX = 0;
    this.timeSec = 0;
    this.stagePadIndex = 0;

    if (this.currentLevel.launchpads && this.currentLevel.launchpads.length > 1) {
      this.currentLevel = this.createMultiPadStretchLevel(0);
    }

    if (this.currentLevel.boss) {
      this.bossRuntime = createBossRuntime(this.currentLevel.boss, 0);
      // Pre-warm attacks so shockwaves & lasers are already sweeping through the gauntlet
      for (let i = 0; i < 420; i++) {
        stepBossRuntime(
          this.currentLevel.boss,
          this.bossRuntime,
          this.currentLevel.spawn,
          PHYSICS_DT,
          this.currentLevel.worldWidth,
          this.currentLevel.planets,
          i * PHYSICS_DT,
          0
        );
      }
    } else {
      this.bossRuntime = undefined;
    }

    this.prepareNextProbe();
    this.overlayEl.classList.add('hidden');
    this.hudEl.classList.remove('hidden');
    this.syncHud();
    this.maybeShowObstacleGuides();
  }

  private prepareNextProbe(): void {
    this.phase = 'aiming';
    this.isDragging = false;
    this.activePointerId = null;
    this.dragOriginWorld = null;
    this.touchPullScreen = null;
    this.dragLaunchVel = null;
    this.previewPoints = [];
    this.activeAttemptTrail = [{ ...this.currentLevel.spawn }];
    this.collectedStarIds = new Set(this.bankedStarIds);

    this.probe = {
      pos: { ...this.currentLevel.spawn },
      vel:
        this.currentLevel.freeFloating && this.currentLevel.initialDrift
          ? { ...this.currentLevel.initialDrift }
          : { x: 0, y: 0 },
      radius: PROBE_RADIUS,
      launched: false,
      trail: [],
    };

    this.btnAbortEl.classList.add('hidden');
    this.updateOverviewVisibility();
    this.syncHud();
  }

  private syncHud(): void {
    this.hudModeEl.textContent =
      this.mode === 'standard' ? 'STORY' : this.mode.toUpperCase();
    this.hudModeEl.className = `mode-pill ${this.mode}`;

    this.hudTitleEl.textContent =
      this.mode === 'endless'
        ? `PAD ${this.endlessPadsCleared}`
        : this.currentLevel.launchpads && this.currentLevel.launchpads.length > 1
          ? this.currentLevel.boss
            ? this.bossRuntime?.phase === 2
              ? 'BOSS · CORE'
              : `BOSS · PAD ${Math.min(5, this.stagePadIndex + 1)}/5`
            : `LV ${this.currentLevel.id} · ${this.stagePadIndex + 1}/${this.currentLevel.launchpads.length - 1}`
          : `LV ${this.currentLevel.id}`;

    this.hudLaunchesEl.innerHTML = '';
    if (this.mode === 'endless') {
      this.hudProbesWrapEl.classList.add('hidden');
    } else {
      this.hudProbesWrapEl.classList.remove('hidden');
      const maxLaunches = this.getMaxLaunches();
      for (let i = 0; i < maxLaunches; i++) {
        const pip = document.createElement('span');
        pip.className = `pip${i >= this.launchesLeft ? ' used' : ''}`;
        this.hudLaunchesEl.appendChild(pip);
      }
    }

    this.hudStarsEl.innerHTML = '';
    if (this.mode === 'endless') {
      const countEl = document.createElement('span');
      countEl.className = 'hud-star-count';
      countEl.textContent = `★ ${this.endlessTotalStars}`;
      this.hudStarsEl.appendChild(countEl);
    } else {
      const activeStarCount =
        this.currentLevel.boss ||
        (this.currentLevel.launchpads && this.currentLevel.launchpads.length > 1)
          ? new Set([...this.bankedStarIds, ...this.collectedStarIds]).size
          : this.collectedStarIds.size;

      for (let i = 0; i < 3; i++) {
        const starEl = document.createElement('span');
        starEl.className = `hud-star${i < activeStarCount ? ' earned' : ''}`;
        starEl.textContent = '★';
        this.hudStarsEl.appendChild(starEl);
      }
    }

    if (this.currentLevel.boss && this.bossRuntime) {
      this.hudBossWrapEl.classList.remove('hidden');
      const bossLabel = this.hudBossWrapEl.querySelector('.boss-label');
      if (bossLabel) {
        bossLabel.textContent = this.bossRuntime.phase === 1 ? 'SHELL' : 'CORE';
      }
      this.hudBossHpEl.innerHTML = '';
      if (this.bossRuntime.phase === 1) {
        for (let i = 0; i < this.bossRuntime.maxShellHp; i++) {
          const pip = document.createElement('span');
          pip.className = `boss-pip shell${i >= this.bossRuntime.shellHp ? ' broken' : ''}`;
          this.hudBossHpEl.appendChild(pip);
        }
      } else {
        for (let i = 0; i < this.bossRuntime.maxHp; i++) {
          const pip = document.createElement('span');
          pip.className = `boss-pip${i >= this.bossRuntime.hp ? ' broken' : ''}`;
          this.hudBossHpEl.appendChild(pip);
        }
      }
    } else {
      this.hudBossWrapEl.classList.add('hidden');
    }
  }

  private getCanvasTransform(): CameraTransform {
    if (this.lastTransform) return this.lastTransform;
    return computeCameraTransform(
      window.innerWidth,
      window.innerHeight,
      this.currentLevel,
      this.overviewMode,
      this.cameraX
    );
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.phase !== 'aiming') return;
    const transform = this.getCanvasTransform();
    const worldPt = screenToWorld({ x: e.clientX, y: e.clientY }, transform);
    const isTouch = e.pointerType === 'touch';
    const grabRadius = isTouch ? GRAB_RADIUS * 1.3 : GRAB_RADIUS;
    const nearProbe = dist(worldPt, this.probe.pos) <= grabRadius;

    if (!nearProbe && !isTouch) return;

    this.isDragging = true;
    this.activePointerId = e.pointerId;
    this.canvas.setPointerCapture?.(e.pointerId);

    if (isTouch) {
      const origin = nearProbe
        ? worldToScreen(this.probe.pos, transform)
        : { x: e.clientX, y: e.clientY };
      this.dragOriginWorld = null;
      this.touchPullScreen = {
        origin,
        current: { x: e.clientX, y: e.clientY },
        maxPullPx: this.getMaxTouchPullPx(),
      };
      this.updateTouchDragVector(e.clientX, e.clientY);
    } else {
      this.touchPullScreen = null;
      this.dragOriginWorld = null;
      this.updateDragVector(worldPt);
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.isDragging || e.pointerId !== this.activePointerId) return;
    if (this.touchPullScreen) {
      this.updateTouchDragVector(e.clientX, e.clientY);
      return;
    }
    const transform = this.getCanvasTransform();
    const worldPt = screenToWorld({ x: e.clientX, y: e.clientY }, transform);
    this.updateDragVector(worldPt);
  }

  private updateTouchDragVector(clientX: number, clientY: number): void {
    if (!this.touchPullScreen) return;
    this.touchPullScreen.current = { x: clientX, y: clientY };
    const { origin, maxPullPx } = this.touchPullScreen;
    const dx = origin.x - clientX;
    const dy = origin.y - clientY;
    const rawDist = Math.hypot(dx, dy);

    if (rawDist < 10) {
      this.dragLaunchVel = null;
      this.previewPoints = [];
      return;
    }

    const clamped = Math.min(maxPullPx, rawDist);
    const speed = (clamped / maxPullPx) * this.currentLevel.maxLaunchSpeed;
    this.dragLaunchVel = {
      x: (dx / rawDist) * speed,
      y: (dy / rawDist) * speed,
    };
    this.refreshPreview();
  }

  private updateDragVector(pointerWorld: Vec2): void {
    const anchor = this.dragOriginWorld ?? this.probe.pos;
    const dx = anchor.x - pointerWorld.x;
    const dy = anchor.y - pointerWorld.y;
    const rawDist = Math.hypot(dx, dy);

    if (rawDist < MIN_PULL_DIST) {
      this.dragLaunchVel = null;
      this.previewPoints = [];
      return;
    }

    const clamped = Math.min(MAX_PULL_DIST, rawDist);
    const speed = (clamped / MAX_PULL_DIST) * this.currentLevel.maxLaunchSpeed;
    const nx = dx / rawDist;
    const ny = dy / rawDist;

    this.dragLaunchVel = { x: nx * speed, y: ny * speed };
    this.refreshPreview();
  }

  private refreshPreview(): void {
    if (!this.dragLaunchVel) {
      this.previewPoints = [];
      return;
    }
    const effectiveVel: Vec2 = this.currentLevel.freeFloating
      ? {
          x: this.probe.vel.x + this.dragLaunchVel.x,
          y: this.probe.vel.y + this.dragLaunchVel.y,
        }
      : this.dragLaunchVel;

    this.previewPoints = simulateTrajectoryPreview(
      this.probe.pos,
      effectiveVel,
      this.currentLevel,
      this.timeSec,
      undefined,
      this.bossRuntime ? { x: this.bossRuntime.x, y: this.bossRuntime.y } : undefined
    );
  }

  private onPointerUp(e: PointerEvent): void {
    if (!this.isDragging || e.pointerId !== this.activePointerId) return;
    this.isDragging = false;
    this.activePointerId = null;
    this.dragOriginWorld = null;
    this.touchPullScreen = null;
    if (this.canvas.hasPointerCapture?.(e.pointerId)) {
      this.canvas.releasePointerCapture(e.pointerId);
    }

    if (e.type === 'pointercancel' || !this.dragLaunchVel) {
      this.dragLaunchVel = null;
      this.previewPoints = [];
      return;
    }

    const launchVel = this.dragLaunchVel;
    const powerRatio = Math.min(
      1,
      Math.hypot(launchVel.x, launchVel.y) / this.currentLevel.maxLaunchSpeed
    );

    if (this.currentLevel.freeFloating) {
      this.probe.vel = {
        x: this.probe.vel.x + launchVel.x,
        y: this.probe.vel.y + launchVel.y,
      };
    } else {
      this.probe.vel = { ...launchVel };
    }

    // Ensure Pad 5 quick-flick launches never hit an unshattered Phase 1 shell while the 5th orb is still in flight
    if (
      this.currentLevel.boss &&
      this.bossRuntime &&
      this.stagePadIndex >= (this.currentLevel.launchpads?.length ?? 0) - 1 &&
      this.bossRuntime.phase === 1
    ) {
      this.bossRuntime.padOrbs = [];
      this.bossRuntime.shellHp = 0;
      this.bossRuntime.phase = 2;
      this.phaseFlashText = 'CORE EXPOSED';
      this.phaseFlashTimer = 2.6;
      if (this.mode === 'standard') {
        this.launchesLeft = this.getMaxLaunches();
      }
      this.syncHud();
    }

    this.probe.launched = true;
    this.dragLaunchVel = null;
    this.previewPoints = [];
    this.phase = 'flying';
    this.btnAbortEl.classList.remove('hidden');
    this.sound.playLaunch(powerRatio);
  }

  private abortLaunch(): void {
    if (this.phase !== 'flying') return;
    this.spawnBurst(this.probe.pos, '#8da2c9', 14);
    this.handleMissOrAbort();
  }

  private handleMissOrAbort(): void {
    this.sound.playCrash();
    if (this.activeAttemptTrail.length > 2) {
      this.ghostTrail = [...this.activeAttemptTrail];
    }

    if (this.mode === 'endless') {
      this.triggerEndlessGameOver('MISSED PAD');
      return;
    }

    this.launchesLeft -= 1;
    if (this.launchesLeft <= 0) {
      this.triggerOutOfLaunches();
    } else {
      this.prepareNextProbe();
    }
  }

  private handleCrash(pos: Vec2, isPlanetOrHazard: boolean): void {
    this.sound.playCrash();
    this.spawnBurst(pos, '#ff4d6d', 26);

    if (this.activeAttemptTrail.length > 2) {
      this.ghostTrail = [...this.activeAttemptTrail];
    }

    if (this.mode === 'endless' && isPlanetOrHazard) {
      this.triggerEndlessGameOver('CRASHED');
      return;
    }

    this.launchesLeft -= 1;
    if (this.launchesLeft <= 0) {
      this.triggerOutOfLaunches();
    } else {
      this.prepareNextProbe();
    }
  }

  private handleTargetWin(pos: Vec2): void {
    const hasMultiPad = Boolean(
      this.currentLevel.launchpads && this.currentLevel.launchpads.length > 1
    );
    const isBossPad = Boolean(this.currentLevel.boss && hasMultiPad);
    const isIntermediateStagePad =
      hasMultiPad &&
      (isBossPad ||
        this.stagePadIndex < this.currentLevel.launchpads!.length - 2);

    if (!isIntermediateStagePad) {
      this.sound.playVictory();
    } else {
      this.sound.playStar(2);
    }
    this.spawnBurst(pos, '#4ef59c', 32);

    if (this.mode === 'endless') {
      this.endlessPadsCleared += 1;
      if (this.endlessPadsCleared > this.save.endlessBestLevel) {
        this.save.endlessBestLevel = this.endlessPadsCleared;
        writeSaveData(this.save);
      }
      this.ghostTrail = [];
      this.currentLevel = advanceEndlessWorld(
        this.currentLevel,
        this.endlessPadsCleared,
        this.endlessSeed
      );
      this.prepareNextProbe();
      this.maybeShowObstacleGuides();
      return;
    }

    if (isIntermediateStagePad) {
      for (const sid of this.collectedStarIds) {
        this.bankedStarIds.add(sid);
      }
      if (isBossPad && this.bossRuntime) {
        spawnBossPadOrb(this.bossRuntime, pos);
      }
      this.stagePadIndex += 1;
      this.ghostTrail = [];
      this.currentLevel = this.createMultiPadStretchLevel(this.stagePadIndex);
      this.prepareNextProbe();
      this.maybeShowObstacleGuides();
      return;
    }

    for (const sid of this.collectedStarIds) {
      this.bankedStarIds.add(sid);
    }
    const starsEarned = hasMultiPad
      ? this.bankedStarIds.size
      : this.collectedStarIds.size;

    if (this.mode === 'standard') {
      const prev = this.save.standardStars[this.currentLevel.id] ?? 0;
      if (starsEarned > prev) {
        this.save.standardStars[this.currentLevel.id] = starsEarned;
      }
      if (this.currentLevel.id + 1 > this.save.standardUnlocked) {
        this.save.standardUnlocked = Math.min(
          CAMPAIGN_LEVELS.length,
          this.currentLevel.id + 1
        );
      }
      writeSaveData(this.save);
    } else if (this.mode === 'hardcore') {
      const prev = this.save.hardcoreStars[this.currentLevel.id] ?? 0;
      if (starsEarned > prev) {
        this.save.hardcoreStars[this.currentLevel.id] = starsEarned;
      }
      if (this.currentLevel.id > this.save.hardcoreBestLevel) {
        this.save.hardcoreBestLevel = this.currentLevel.id;
      }
      if (this.currentLevel.id + 1 > this.save.hardcoreUnlocked) {
        this.save.hardcoreUnlocked = Math.min(
          CAMPAIGN_LEVELS.length,
          this.currentLevel.id + 1
        );
      }
      writeSaveData(this.save);
    }

    this.showLevelClearModal(starsEarned);
  }

  private handleBossWeakSpotHit(pos: Vec2): void {
    if (!this.bossRuntime || !this.currentLevel.boss) return;

    this.sound.playBossHit();
    this.spawnBurst(pos, '#4ef59c', 34);
    this.bossRuntime.hp -= 1;
    this.bossRuntime.hitFlash = 0.25;

    for (const sid of this.collectedStarIds) {
      this.bankedStarIds.add(sid);
    }

    if (this.activeAttemptTrail.length > 2) {
      this.ghostTrail = [...this.activeAttemptTrail];
    }

    if (this.bossRuntime.hp <= 0) {
      this.sound.playVictory();
      this.spawnBurst({ x: this.bossRuntime.x, y: this.bossRuntime.y }, '#ffd166', 65);
      const starsEarned = this.bankedStarIds.size;

      if (this.mode === 'standard') {
        const newlyUnlocked = !this.save.storyCompleted;
        const prev = this.save.standardStars[this.currentLevel.id] ?? 0;
        if (starsEarned > prev) {
          this.save.standardStars[this.currentLevel.id] = starsEarned;
        }
        this.save.storyCompleted = true;
        writeSaveData(this.save);
        this.showCampaignVictoryModal(starsEarned, true, newlyUnlocked);
      } else if (this.mode === 'hardcore') {
        const prev = this.save.hardcoreStars[this.currentLevel.id] ?? 0;
        if (starsEarned > prev) {
          this.save.hardcoreStars[this.currentLevel.id] = starsEarned;
        }
        this.save.hardcoreBestLevel = HARDCORE_LEVELS.length;
        writeSaveData(this.save);
        this.showCampaignVictoryModal(starsEarned, false, false);
      }
      return;
    }

    this.prepareNextProbe();
  }

  private openPauseMenu(): void {
    if (this.phase !== 'aiming' && this.phase !== 'flying') return;
    this.pausedFromPhase = this.phase;
    this.phase = 'paused';
    this.isDragging = false;
    this.activePointerId = null;

    this.overlayEl.className = 'overlay';
    this.overlayCardEl.className = 'overlay-card';
    this.overlayEl.classList.remove('hidden');

    const restartLabel = this.mode === 'endless' ? 'RESTART RUN' : 'RESTART LEVEL';
    this.overlayCardEl.innerHTML = `
      <h2 class="screen-title">PAUSED</h2>
      <div class="pause-stack">
        <button id="pause-resume" class="primary-btn">RESUME</button>
        <button id="pause-restart" class="secondary-btn">${restartLabel}</button>
        <button id="pause-mute" class="secondary-btn">SOUND: ${this.sound.isMuted() ? 'OFF' : 'ON'}</button>
        <button id="pause-title" class="secondary-btn">TITLE SCREEN</button>
      </div>
    `;

    document.getElementById('pause-resume')!.addEventListener('click', () => {
      this.resumeFromPause();
    });
    document.getElementById('pause-restart')!.addEventListener('click', () => {
      if (this.mode === 'endless') {
        this.startEndlessRun();
      } else {
        this.startCampaignLevel(this.mode === 'hardcore' ? 'hardcore' : 'standard', this.levelIndex);
      }
    });
    const muteBtn = document.getElementById('pause-mute')!;
    muteBtn.addEventListener('click', () => {
      this.toggleMute();
      muteBtn.textContent = `SOUND: ${this.sound.isMuted() ? 'OFF' : 'ON'}`;
    });
    document.getElementById('pause-title')!.addEventListener('click', () => {
      this.showTitleScreen();
    });
  }

  private resumeFromPause(): void {
    if (this.phase !== 'paused') return;
    this.phase = this.pausedFromPhase;
    this.overlayEl.classList.add('hidden');
  }

  private triggerOutOfLaunches(): void {
    this.sound.playGameOver();
    this.phase = 'modal';
    this.isDragging = false;
    this.btnAbortEl.classList.add('hidden');
    this.syncHud();

    this.overlayEl.className = 'overlay';
    this.overlayCardEl.className = 'overlay-card';
    this.overlayEl.classList.remove('hidden');

    if (this.mode === 'hardcore') {
      this.overlayCardEl.innerHTML = `
        <h2 class="screen-title">PROBE LOST</h2>
        <p class="stat-line">LV ${this.currentLevel.id} · 1 LIFE</p>
        <div class="btn-row">
          <button id="modal-retry-hc" class="primary-btn">RETRY</button>
          <button id="modal-menu" class="secondary-btn">MENU</button>
        </div>
      `;
      document.getElementById('modal-retry-hc')!.addEventListener('click', () => {
        this.startCampaignLevel('hardcore', this.levelIndex);
      });
    } else {
      this.overlayCardEl.innerHTML = `
        <h2 class="screen-title">OUT OF PROBES</h2>
        <p class="stat-line">LV ${this.currentLevel.id}</p>
        <div class="btn-row">
          <button id="modal-retry" class="primary-btn">RETRY</button>
          <button id="modal-menu" class="secondary-btn">MENU</button>
        </div>
      `;
      document.getElementById('modal-retry')!.addEventListener('click', () => {
        this.startCampaignLevel('standard', this.levelIndex);
      });
    }
    document.getElementById('modal-menu')!.addEventListener('click', () => {
      this.showTitleScreen();
    });
  }

  private triggerEndlessGameOver(reason: string): void {
    this.sound.playGameOver();
    this.phase = 'modal';
    this.isDragging = false;
    this.btnAbortEl.classList.add('hidden');
    let dirty = false;
    if (this.endlessPadsCleared > this.save.endlessBestLevel) {
      this.save.endlessBestLevel = this.endlessPadsCleared;
      dirty = true;
    }
    if (this.endlessTotalStars > this.save.endlessBestStars) {
      this.save.endlessBestStars = this.endlessTotalStars;
      dirty = true;
    }
    if (dirty) writeSaveData(this.save);

    this.overlayEl.className = 'overlay';
    this.overlayCardEl.className = 'overlay-card';
    this.overlayEl.classList.remove('hidden');
    this.overlayCardEl.innerHTML = `
      <h2 class="screen-title">${reason}</h2>
      <p class="stat-line">PADS ${this.endlessPadsCleared} · BEST ${this.save.endlessBestLevel}</p>
      <p class="stat-line" style="color: var(--gold); margin-top: -8px;">STARS ${this.endlessTotalStars} ★ · BEST ${this.save.endlessBestStars} ★</p>
      <div class="btn-row">
        <button id="modal-endless-retry" class="primary-btn">RETRY</button>
        <button id="modal-menu" class="secondary-btn">MENU</button>
      </div>
    `;
    document.getElementById('modal-endless-retry')!.addEventListener('click', () => {
      this.startEndlessRun();
    });
    document.getElementById('modal-menu')!.addEventListener('click', () => {
      this.showTitleScreen();
    });
  }

  private showLevelClearModal(starsEarned: number): void {
    this.phase = 'modal';
    this.btnAbortEl.classList.add('hidden');
    const starsStr = '★'.repeat(starsEarned) + '☆'.repeat(3 - starsEarned);
    const hasNext = this.levelIndex + 1 < CAMPAIGN_LEVELS.length;

    this.overlayEl.className = 'overlay';
    this.overlayCardEl.className = 'overlay-card';
    this.overlayEl.classList.remove('hidden');
    this.overlayCardEl.innerHTML = `
      <h2 class="screen-title">LV ${this.currentLevel.id} CLEARED</h2>
      <div class="result-stars">${starsStr}</div>
      <div class="btn-row">
        ${hasNext ? '<button id="modal-next" class="primary-btn">NEXT</button>' : ''}
        <button id="modal-replay" class="secondary-btn">REPLAY</button>
        <button id="modal-menu" class="secondary-btn">MENU</button>
      </div>
    `;

    document.getElementById('modal-next')?.addEventListener('click', () => {
      this.startCampaignLevel(
        this.mode === 'hardcore' ? 'hardcore' : 'standard',
        this.levelIndex + 1
      );
    });
    document.getElementById('modal-replay')!.addEventListener('click', () => {
      this.startCampaignLevel(
        this.mode === 'hardcore' ? 'hardcore' : 'standard',
        this.levelIndex
      );
    });
    document.getElementById('modal-menu')!.addEventListener('click', () => {
      this.showTitleScreen();
    });
  }

  private showCampaignVictoryModal(
    starsEarned: number,
    isStoryMode: boolean,
    newlyUnlocked: boolean
  ): void {
    this.phase = 'modal';
    this.btnAbortEl.classList.add('hidden');
    const starsStr = '★'.repeat(starsEarned) + '☆'.repeat(3 - starsEarned);

    this.overlayEl.className = 'overlay';
    this.overlayCardEl.className = 'overlay-card';
    this.overlayEl.classList.remove('hidden');

    if (isStoryMode) {
      this.overlayCardEl.innerHTML = `
        <h2 class="screen-title">VICTORY</h2>
        <div class="result-stars">${starsStr}</div>
        <p class="stat-line ${newlyUnlocked ? 'unlock-banner' : ''}">${newlyUnlocked ? 'HARDCORE MODE UNLOCKED!' : 'MOTHERSHIP DESTROYED'}</p>
        <div class="btn-row">
          <button id="modal-hardcore" class="primary-btn">PLAY HARDCORE</button>
          <button id="modal-endless" class="secondary-btn">ENDLESS</button>
          <button id="modal-menu" class="secondary-btn">MENU</button>
        </div>
      `;
      document.getElementById('modal-hardcore')!.addEventListener('click', () => {
        this.showLevelSelectScreen('hardcore');
      });
    } else {
      this.overlayCardEl.innerHTML = `
        <h2 class="screen-title">HARDCORE VICTORY</h2>
        <div class="result-stars">${starsStr}</div>
        <p class="stat-line">OMEGA MOTHERSHIP DESTROYED</p>
        <div class="btn-row">
          <button id="modal-endless" class="primary-btn">ENDLESS</button>
          <button id="modal-menu" class="secondary-btn">MENU</button>
        </div>
      `;
    }

    document.getElementById('modal-endless')!.addEventListener('click', () => {
      this.startEndlessRun();
    });
    document.getElementById('modal-menu')!.addEventListener('click', () => {
      this.showTitleScreen();
    });
  }

  private showPhoneLandscapeSplash(): void {
    this.phase = 'menu';
    this.isDragging = false;
    this.hudEl.classList.add('hidden');
    this.overlayEl.className = 'overlay screen-mode';
    this.overlayEl.classList.remove('hidden');
    this.overlayCardEl.className = 'overlay-card fullscreen landscape-splash-card';
    this.overlayCardEl.innerHTML = `
      <div class="landscape-splash-icon" aria-hidden="true">
        <div class="phone-outline">
          <div class="phone-arrow">↻</div>
        </div>
      </div>
      <h2 class="screen-title landscape-splash-title">BEST TO PLAY ON LANDSCAPE</h2>
      <p class="arcade-sub landscape-splash-sub">TAP TO CONTINUE</p>
    `;

    let finished = false;
    const transitionToMenu = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(autoTimer);
      this.overlayEl.removeEventListener('click', transitionToMenu);
      this.overlayCardEl.classList.add('splash-fade-out');
      window.setTimeout(() => {
        this.showTitleScreen(true);
      }, 360);
    };

    const autoTimer = window.setTimeout(transitionToMenu, 1900);
    this.overlayEl.addEventListener('click', transitionToMenu, { once: true });
  }

  private showTitleScreen(fadeIn = false): void {
    this.phase = 'menu';
    this.isDragging = false;
    this.hudEl.classList.add('hidden');
    this.overlayEl.className = 'overlay screen-mode';
    this.overlayEl.classList.remove('hidden');

    const totalStars = Object.values(this.save.standardStars).reduce((a, b) => a + b, 0);
    const hardcoreStars = Object.values(this.save.hardcoreStars).reduce((a, b) => a + b, 0);
    const maxStars = CAMPAIGN_LEVELS.length * 3;
    const hardcoreLocked = !this.save.storyCompleted;

    this.overlayCardEl.className = `overlay-card fullscreen title-screen${fadeIn ? ' menu-fade-in' : ''}`;
    this.overlayCardEl.innerHTML = `
      <h1 class="arcade-title">ORBIT SLINGSHOT</h1>
      <p class="arcade-sub">GRAVITY ARCADE</p>

      <div class="title-menu-stack">
        <button id="btn-title-story" class="arcade-menu-btn">
          <span>STORY</span>
          <span class="menu-stat">${totalStars}/${maxStars} ★</span>
        </button>
        <button id="btn-title-hardcore" class="arcade-menu-btn hardcore" ${hardcoreLocked ? 'disabled' : ''}>
          <span>HARDCORE</span>
          <span class="menu-stat">${hardcoreLocked ? 'LOCKED' : `${hardcoreStars}/${maxStars} ★`}</span>
        </button>
        <button id="btn-title-endless" class="arcade-menu-btn endless">
          <span>ENDLESS</span>
          <span class="menu-stat">PAD ${this.save.endlessBestLevel} · ${this.save.endlessBestStars} ★</span>
        </button>
      </div>
    `;

    document.getElementById('btn-title-story')!.addEventListener('click', () => {
      this.showLevelSelectScreen('standard');
    });
    if (!hardcoreLocked) {
      document.getElementById('btn-title-hardcore')!.addEventListener('click', () => {
        this.showLevelSelectScreen('hardcore');
      });
    }
    document.getElementById('btn-title-endless')!.addEventListener('click', () => {
      this.startEndlessRun();
    });
  }

  private showLevelSelectScreen(mode: 'standard' | 'hardcore'): void {
    const isHardcore = mode === 'hardcore';
    const levels = this.getCampaignLevels(mode);
    const unlocked = isHardcore
      ? this.save.hardcoreUnlocked
      : this.save.standardUnlocked;

    const tilesHtml = levels.map((lvl, idx) => {
      const canSelect = lvl.id <= unlocked;
      const earned = isHardcore
        ? this.save.hardcoreStars[lvl.id] ?? 0
        : this.save.standardStars[lvl.id] ?? 0;
      const stars = earned > 0 ? '★'.repeat(earned) + '☆'.repeat(3 - earned) : '☆☆☆';
      return `
        <button class="level-tile${lvl.boss ? ' boss' : ''}" data-lvl="${idx}" ${canSelect ? '' : 'disabled'}>
          <span class="level-tile-num">${lvl.boss ? 'BOSS' : lvl.id}</span>
          <span class="level-tile-stars">${stars}</span>
        </button>
      `;
    }).join('');

    this.overlayEl.className = 'overlay screen-mode';
    this.overlayCardEl.className = 'overlay-card fullscreen';
    this.overlayCardEl.innerHTML = `
      <div class="screen-header">
        <h2 class="screen-title">${isHardcore ? 'HARDCORE · 1 LIFE' : 'STORY'}</h2>
        <button id="btn-select-back" class="secondary-btn">BACK</button>
      </div>
      <div class="level-grid">${tilesHtml}</div>
    `;

    document.getElementById('btn-select-back')!.addEventListener('click', () => {
      this.showTitleScreen();
    });

    this.overlayCardEl.querySelectorAll<HTMLButtonElement>('.level-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.lvl ?? '0');
        this.startCampaignLevel(mode, idx);
      });
    });
  }

  private showFirstTimeIntroScreen(onContinue: () => void): void {
    this.phase = 'menu';
    this.isDragging = false;
    this.hudEl.classList.add('hidden');
    this.overlayEl.className = 'overlay screen-mode';
    this.overlayEl.classList.remove('hidden');
    this.overlayCardEl.className = 'overlay-card fullscreen intro-screen';
    this.overlayCardEl.innerHTML = buildFirstTimeGuideHtml();

    document.getElementById('btn-intro-launch')!.addEventListener('click', () => {
      this.save.introSeen = true;
      writeSaveData(this.save);
      onContinue();
    });
  }

  private maybeShowObstacleGuides(): void {
    const unseen = getUnseenObstaclesForLevel(
      this.currentLevel,
      this.save.seenObstacleGuides
    );
    if (unseen.length > 0) {
      this.showObstacleGuideQueue(unseen, 0);
    }
  }

  private showObstacleGuideQueue(queue: ObstacleGuideKind[], index: number): void {
    const kind = queue[index];
    if (!kind) {
      this.overlayEl.classList.add('hidden');
      this.phase = 'aiming';
      return;
    }

    this.phase = 'modal';
    this.isDragging = false;
    this.overlayEl.className = 'overlay obstacle-popup';
    this.overlayEl.classList.remove('hidden');
    this.overlayCardEl.className = 'overlay-card obstacle-guide-card';
    this.overlayCardEl.innerHTML = buildObstacleGuideHtml(
      kind,
      index + 1 < queue.length
    );

    document.getElementById('btn-obs-dismiss')!.addEventListener('click', () => {
      if (!this.save.seenObstacleGuides.includes(kind)) {
        this.save.seenObstacleGuides.push(kind);
        writeSaveData(this.save);
      }
      this.showObstacleGuideQueue(queue, index + 1);
    });
  }

  private spawnBurst(pos: Vec2, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 190;
      const life = 0.35 + Math.random() * 0.45;
      this.particles.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life,
        maxLife: life,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  private stepSimulation(frameDt: number): void {
    const simDt = frameDt * (this.phase === 'flying' ? this.speedMultiplier : 1);
    this.physicsAccumulator += simDt;

    while (this.physicsAccumulator >= PHYSICS_DT) {
      this.physicsAccumulator -= PHYSICS_DT;
      this.timeSec += PHYSICS_DT;

      if (this.currentLevel.boss && this.bossRuntime) {
        const bossResult = stepBossRuntime(
          this.currentLevel.boss,
          this.bossRuntime,
          this.probe.pos,
          PHYSICS_DT,
          this.currentLevel.worldWidth,
          this.currentLevel.planets,
          this.timeSec,
          this.cameraX
        );
        if (bossResult.firedSalvo) {
          this.sound.playLaserPew();
        }
        for (const impact of bossResult.shellImpacts) {
          this.sound.playBossHit();
          this.spawnBurst(impact, '#ffd166', 28);
          this.syncHud();
        }
        if (bossResult.enteredPhase2) {
          this.sound.playVictory();
          this.spawnBurst(
            { x: this.bossRuntime.x, y: this.bossRuntime.y },
            '#4ef59c',
            55
          );
          this.phaseFlashText = 'CORE EXPOSED';
          this.phaseFlashTimer = 2.6;
          if (this.mode === 'standard') {
            this.launchesLeft = this.getMaxLaunches();
          }
          this.syncHud();
        }
      }

      const shouldSimulateProbe =
        this.phase === 'flying' ||
        (this.phase === 'aiming' && this.currentLevel.freeFloating);

      if (shouldSimulateProbe) {
        const outcomes = stepProbePhysics(
          this.probe,
          this.currentLevel,
          this.timeSec,
          this.collectedStarIds,
          this.bossRuntime,
          PHYSICS_DT
        );

        if (this.probe.launched) {
          this.trailSampleCounter++;
          if (this.trailSampleCounter % 2 === 0) {
            this.probe.trail.push({ ...this.probe.pos });
            this.activeAttemptTrail.push({ ...this.probe.pos });
            if (this.probe.trail.length > 95) {
              this.probe.trail.shift();
            }
          }
        }

        for (const outcome of outcomes) {
          if (outcome.type === 'star') {
            this.sound.playStar(this.collectedStarIds.size);
            if (this.mode === 'endless') {
              this.endlessTotalStars += 1;
              if (this.endlessTotalStars > this.save.endlessBestStars) {
                this.save.endlessBestStars = this.endlessTotalStars;
                writeSaveData(this.save);
              }
            }
            const star = this.currentLevel.stars.find((s) => s.id === outcome.starId);
            if (star) this.spawnBurst(star, '#ffd166', 18);
            this.syncHud();
          } else if (outcome.type === 'shockwave_push') {
            this.sound.playShockwave();
            this.spawnBurst(outcome.pos, '#ff7c94', 12);
          } else if (
            outcome.type === 'crash_planet' ||
            outcome.type === 'crash_boss_hull' ||
            outcome.type === 'crash_plasma'
          ) {
            this.handleCrash(outcome.pos, true);
            return;
          } else if (outcome.type === 'out_of_bounds') {
            this.handleMissOrAbort();
            return;
          } else if (outcome.type === 'hit_target') {
            this.handleTargetWin(outcome.pos);
            return;
          } else if (outcome.type === 'hit_boss_weakspot') {
            this.handleBossWeakSpotHit(outcome.pos);
            return;
          }
        }
      }
    }

    if (this.phase === 'aiming' && this.isDragging && this.dragLaunchVel) {
      this.previewUpdateCounter++;
      if (this.currentLevel.freeFloating || this.previewUpdateCounter % 4 === 0) {
        this.refreshPreview();
      }
    }

    if (this.phaseFlashTimer > 0) {
      this.phaseFlashTimer = Math.max(0, this.phaseFlashTimer - frameDt);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * frameDt;
      p.y += p.vy * frameDt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= frameDt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Smooth parallax camera tracking (Endless, multi-pad, wide, or zoomed portrait viewports)
    const viewWidth = getViewportViewWidth(
      window.innerWidth,
      window.innerHeight,
      this.currentLevel,
      this.overviewMode
    );
    const isPadChain = Boolean(
      this.currentLevel.isEndless ||
        (this.currentLevel.launchpads && this.currentLevel.launchpads.length > 1)
    );
    if (!this.overviewMode && viewWidth < this.currentLevel.worldWidth) {
      const maxCamX = Math.max(0, this.currentLevel.worldWidth - viewWidth);
      const targetCamX = isPadChain
        ? this.phase === 'flying'
          ? this.probe.pos.x - viewWidth * 0.34
          : this.currentLevel.spawn.x - 165
        : this.phase === 'flying'
          ? this.probe.pos.x - viewWidth * 0.38
          : this.probe.pos.x - 165;
      const clamped = Math.max(0, Math.min(maxCamX, targetCamX));
      this.cameraX += (clamped - this.cameraX) * Math.min(1, frameDt * 5.5);
    }
  }

  private loop(nowMs: number): void {
    const frameDt =
      this.lastFrameMs === 0 ? 0.016 : Math.min(0.05, (nowMs - this.lastFrameMs) / 1000);
    this.lastFrameMs = nowMs;

    if (this.phase === 'aiming' || this.phase === 'flying') {
      this.stepSimulation(frameDt);
    } else if (this.phase === 'menu') {
      this.timeSec += frameDt;
      renderSpaceBackdrop(
        this.ctx,
        window.innerWidth,
        window.innerHeight,
        this.timeSec,
        this.timeSec * 24
      );
      requestAnimationFrame((t) => this.loop(t));
      return;
    } else if (this.phase === 'modal') {
      this.timeSec += frameDt;
      const viewWidth = getViewportViewWidth(
        window.innerWidth,
        window.innerHeight,
        this.currentLevel,
        this.overviewMode
      );
      if (!this.overviewMode && viewWidth < this.currentLevel.worldWidth) {
        const targetCamX = this.currentLevel.spawn.x - 165;
        const maxCamX = Math.max(0, this.currentLevel.worldWidth - viewWidth);
        const clamped = Math.max(0, Math.min(maxCamX, targetCamX));
        this.cameraX += (clamped - this.cameraX) * Math.min(1, frameDt * 5.2);
      }
    }

    this.lastTransform = renderFrame(
      this.ctx,
      window.innerWidth,
      window.innerHeight,
      {
        level: this.currentLevel,
        probe: this.probe,
        timeSec: this.timeSec,
        isDragging: this.isDragging,
        dragLaunchVel: this.dragLaunchVel,
        touchPullScreen: this.touchPullScreen,
        previewPoints: this.previewPoints,
        ghostTrail: this.ghostTrail,
        collectedStarIds: this.collectedStarIds,
        bossRuntime: this.bossRuntime,
        particles: this.particles,
        overviewMode: this.overviewMode,
        cameraX: this.cameraX,
        phaseFlash:
          this.phaseFlashTimer > 0
            ? {
                text: this.phaseFlashText,
                alpha: Math.min(1, this.phaseFlashTimer / 0.8),
              }
            : undefined,
      }
    );

    requestAnimationFrame((t) => this.loop(t));
  }
}
