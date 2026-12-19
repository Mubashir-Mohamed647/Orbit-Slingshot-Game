export interface Vec2 {
  x: number;
  y: number;
}

export type PlanetKind = 'standard' | 'dense' | 'repulsor' | 'blackhole' | 'moon';

export interface PlanetDef {
  id: string;
  kind: PlanetKind;
  x: number;
  y: number;
  radius: number;
  /** Gravitational strength parameter (G * M). Positive attracts, negative repels. */
  gravity: number;
  color?: string;
  /** Orbiting moon properties (when kind === 'moon') */
  parentId?: string;
  orbitRadius?: number;
  orbitSpeed?: number; // radians per second
  initialAngle?: number;
}

export interface StarDef {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface TargetDef {
  x: number;
  y: number;
  radius: number;
}

export interface BossConfig {
  x: number;
  y: number;
  hullRadius: number;
  shellLayers: number;
  maxHp: number;
  breachHalfAngle: number;
  moveAmpX: number;
  moveAmpY: number;
  moveSpeedX: number;
  moveSpeedY: number;
  shockwaveInterval: number;
  shockwaveSpeed: number;
  shockwaveMaxRadius: number;
  shockwaveForce: number;
  plasmaInterval: number;
  plasmaSpeed: number;
  plasmaRadius: number;
}

export interface LevelBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  worldWidth: number;
  worldHeight: number;
  spawn: Vec2;
  freeFloating: boolean;
  initialDrift?: Vec2;
  target?: TargetDef;
  boss?: BossConfig;
  planets: PlanetDef[];
  stars: StarDef[];
  maxLaunchSpeed: number;
  hint?: string;
  bounds?: LevelBounds;
  isEndless?: boolean;
  launchpads?: Vec2[];
  pastLaunchpads?: Vec2[];
}

export type GameMode = 'standard' | 'hardcore' | 'endless';

export interface ProbeState {
  pos: Vec2;
  vel: Vec2;
  radius: number;
  launched: boolean;
  trail: Vec2[];
}

export interface BossShockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  force: number;
  hitProbe: boolean;
}

export type PlasmaPattern = 'sweep' | 'wave' | 'gravity' | 'arc';

export interface BossPlasmaOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  pattern: PlasmaPattern;
  age: number;
  waveAmp?: number;
  waveFreq?: number;
  wavePhase?: number;
  perpX?: number;
  perpY?: number;
  turnRate?: number;
  trail: Vec2[];
}

export interface BossPadOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  trail: Vec2[];
}

export interface BossRuntimeState {
  phase: 1 | 2;
  shellHp: number;
  maxShellHp: number;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  phaseTime: number;
  shockwaveTimer: number;
  plasmaTimer: number;
  salvoCount: number;
  shockwaves: BossShockwave[];
  plasmaOrbs: BossPlasmaOrb[];
  padOrbs: BossPadOrb[];
  hitFlash: number;
}

export type ObstacleGuideKind = 'dense' | 'repulsor' | 'blackhole' | 'moon' | 'boss';

export interface SaveData {
  standardUnlocked: number;
  standardStars: Record<number, number>;
  storyCompleted: boolean;
  hardcoreUnlocked: number;
  hardcoreStars: Record<number, number>;
  hardcoreBestLevel: number;
  endlessBestLevel: number;
  endlessBestStars: number;
  muted: boolean;
  introSeen: boolean;
  seenObstacleGuides: ObstacleGuideKind[];
}

export type StepOutcome =
  | { type: 'none' }
  | { type: 'star'; starId: string }
  | { type: 'crash_planet'; planetId: string; pos: Vec2 }
  | { type: 'crash_boss_hull'; pos: Vec2 }
  | { type: 'crash_plasma'; pos: Vec2 }
  | { type: 'shockwave_push'; pos: Vec2 }
  | { type: 'out_of_bounds'; pos: Vec2 }
  | { type: 'hit_target'; pos: Vec2 }
  | { type: 'hit_boss_weakspot'; pos: Vec2 };
