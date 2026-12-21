import type { LevelDef, ObstacleGuideKind } from './types';

interface ObstacleGuideDef {
  kind: ObstacleGuideKind;
  tag: string;
  title: string;
  whatItIs: string;
  whatItDoes: string;
}

const OBSTACLE_GUIDE_ORDER: ObstacleGuideKind[] = [
  'dense',
  'repulsor',
  'blackhole',
  'moon',
  'boss',
];

const OBSTACLE_GUIDES: Record<ObstacleGuideKind, ObstacleGuideDef> = {
  dense: {
    kind: 'dense',
    tag: 'NEW OBSTACLE',
    title: 'DENSE CORE',
    whatItIs: 'Compact neutron star packed with intense gravity.',
    whatItDoes:
      'Bends your probe at much sharper angles on close grazes — avoid its tight core.',
  },
  repulsor: {
    kind: 'repulsor',
    tag: 'NEW OBSTACLE',
    title: 'REPULSOR FIELD',
    whatItIs: 'Magenta anti-gravity core with a reverse field.',
    whatItDoes:
      'Pushes your probe away instead of pulling — bank off its push to steer around hazards.',
  },
  blackhole: {
    kind: 'blackhole',
    tag: 'NEW OBSTACLE',
    title: 'BLACK HOLE',
    whatItIs: 'Extreme gravity singularity with a violet event horizon.',
    whatItDoes:
      'Skim the outer halo for huge speed boosts — crossing the violet ring destroys the probe.',
  },
  moon: {
    kind: 'moon',
    tag: 'NEW OBSTACLE',
    title: 'ORBITING MOON',
    whatItIs: 'Moving satellite circling a host planet in real time.',
    whatItDoes:
      'Keeps moving even while you aim — watch its dashed orbit track and time your launch.',
  },
  boss: {
    kind: 'boss',
    tag: 'BOSS ALERT',
    title: 'MOTHERSHIP GAUNTLET',
    whatItIs: 'Armored alien ship firing red & purple lasers plus force shockwaves.',
    whatItDoes:
      'Phase 1: Land on all glowing attack pads to break its shield. Phase 2: Hit its exposed cyan core 5 times.',
  },
};

export function getUnseenObstaclesForLevel(
  level: LevelDef,
  seen: readonly ObstacleGuideKind[]
): ObstacleGuideKind[] {
  const seenSet = new Set<ObstacleGuideKind>(seen);
  const present = new Set<ObstacleGuideKind>();

  const isStretchView = Boolean(
    level.isEndless || (level.launchpads && level.launchpads.length > 1)
  );
  const planetsToCheck = isStretchView
    ? level.planets.filter(
        (p) =>
          p.x >= level.spawn.x - 40 &&
          (!level.target || p.x <= level.target.x + 280)
      )
    : level.planets;

  for (const planet of planetsToCheck) {
    if (
      planet.kind === 'dense' ||
      planet.kind === 'repulsor' ||
      planet.kind === 'blackhole' ||
      planet.kind === 'moon'
    ) {
      present.add(planet.kind);
    }
  }

  if (level.boss) {
    present.add('boss');
  }

  return OBSTACLE_GUIDE_ORDER.filter((k) => present.has(k) && !seenSet.has(k));
}

export function buildFirstTimeGuideHtml(): string {
  return `
    <div class="intro-header">
      <p class="arcade-sub intro-kicker">FLIGHT BRIEFING</p>
      <h2 class="screen-title intro-heading">HOW TO PLAY</h2>
    </div>

    <div class="intro-diagram" aria-hidden="true">
      <svg viewBox="0 0 420 120" width="100%" height="112">
        <defs>
          <radialGradient id="introPlanet" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#a3e8ff" />
            <stop offset="55%" stop-color="#3278d9" />
            <stop offset="100%" stop-color="#102657" />
          </radialGradient>
          <radialGradient id="introPortal" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#4ef59c" stop-opacity="0.7" />
            <stop offset="100%" stop-color="#5edbff" stop-opacity="0" />
          </radialGradient>
        </defs>

        <!-- Pullback ring + slingshot cord -->
        <circle cx="88" cy="72" r="28" fill="none" stroke="rgba(94,219,255,0.28)" stroke-dasharray="4 4" stroke-width="1.2" />
        <line x1="46" y1="92" x2="88" y2="72" stroke="#ffd166" stroke-width="2.4" />
        <circle cx="46" cy="92" r="4.5" fill="#ffffff" />
        <text x="46" y="111" fill="#ffd166" font-family="Orbitron, monospace" font-size="8.5" font-weight="700" text-anchor="middle">DRAG BACK</text>

        <!-- Curved gravity trajectory arc -->
        <path d="M 88 72 Q 210 10 342 64" fill="none" stroke="#5edbff" stroke-width="2.4" stroke-dasharray="6 5" opacity="0.9" />

        <!-- Probe -->
        <polygon points="99,67 84,65 86,78" fill="#edf4ff" stroke="#5edbff" stroke-width="1.5" />

        <!-- Planet -->
        <circle cx="212" cy="76" r="23" fill="url(#introPlanet)" stroke="rgba(130,220,255,0.75)" stroke-width="1.6" />
        <text x="212" y="111" fill="#90a4cc" font-family="Orbitron, monospace" font-size="8.5" font-weight="700" text-anchor="middle">GRAVITY PULL</text>

        <!-- Star -->
        <polygon points="212,24 215,31 222,31 216,35 218,42 212,38 206,42 208,35 202,31 209,31" fill="#ffd166" />

        <!-- Target portal -->
        <circle cx="348" cy="66" r="22" fill="url(#introPortal)" />
        <circle cx="348" cy="66" r="14" fill="none" stroke="#4ef59c" stroke-width="2.2" stroke-dasharray="8 4" />
        <circle cx="348" cy="66" r="8" fill="none" stroke="#5edbff" stroke-width="1.6" />
        <text x="348" y="102" fill="#4ef59c" font-family="Orbitron, monospace" font-size="8.5" font-weight="700" text-anchor="middle">PORTAL</text>
      </svg>
    </div>

    <div class="intro-grid">
      <div class="intro-tip">
        <div class="intro-tip-title cyan">1. AIM &amp; LAUNCH</div>
        <p class="intro-tip-text">Drag back from the probe to set direction &amp; power, follow the preview curve, and release.</p>
      </div>
      <div class="intro-tip">
        <div class="intro-tip-title">2. USE GRAVITY</div>
        <p class="intro-tip-text">Planets bend your flight path. Skim close for tight slingshots without hitting the surface.</p>
      </div>
      <div class="intro-tip">
        <div class="intro-tip-title gold">3. 3-STAR RUNS</div>
        <p class="intro-tip-text">Grab all 3 gold ★ in one clean flight and enter the portal (or glowing launchpad).</p>
      </div>
      <div class="intro-tip">
        <div class="intro-tip-title danger">4. HAZARDS &amp; HUD</div>
        <p class="intro-tip-text">Crashes or flying off-map cost a probe. Toggle <strong>2X</strong> speed or <strong>ABORT</strong> mid-flight anytime.</p>
      </div>
    </div>

    <div class="btn-row">
      <button id="btn-intro-launch" class="primary-btn intro-launch-btn">LAUNCH MISSION</button>
    </div>
  `;
}

export function buildObstacleGuideHtml(
  kind: ObstacleGuideKind,
  hasMore: boolean
): string {
  const def = OBSTACLE_GUIDES[kind];
  const isBoss = kind === 'boss';
  return `
    <div class="obs-guide-layout">
      <div class="obs-badge ${kind}" aria-hidden="true"></div>
      <div class="obs-body">
        <span class="obs-tag ${isBoss ? 'boss' : ''}">${def.tag}</span>
        <h3 class="obs-title">${def.title}</h3>
        <p class="obs-desc">${def.whatItIs}</p>
        <p class="obs-effect">${def.whatItDoes}</p>
      </div>
    </div>
    <div class="obs-actions">
      <button id="btn-obs-dismiss" class="primary-btn">${hasMore ? 'NEXT' : 'GOT IT'}</button>
    </div>
  `;
}
