import type { ObstacleGuideKind, SaveData } from './types';

const STORAGE_KEY = 'orbit_slingshot_release_v1';
const LEGACY_KEYS = ['orbit_slingshot_save_v1', 'orbit_slingshot_save_v2'];
const VALID_GUIDE_KINDS = new Set<ObstacleGuideKind>([
  'dense',
  'repulsor',
  'blackhole',
  'moon',
  'boss',
]);

const DEFAULT_SAVE: SaveData = {
  standardUnlocked: 1,
  standardStars: {},
  storyCompleted: false,
  hardcoreUnlocked: 1,
  hardcoreStars: {},
  hardcoreBestLevel: 1,
  endlessBestLevel: 0,
  endlessBestStars: 0,
  muted: false,
  introSeen: false,
  seenObstacleGuides: [],
};

export function loadSaveData(): SaveData {
  try {
    for (const oldKey of LEGACY_KEYS) {
      localStorage.removeItem(oldKey);
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SAVE,
        standardStars: {},
        hardcoreStars: {},
        seenObstacleGuides: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const seenObstacleGuides = Array.isArray(parsed.seenObstacleGuides)
      ? parsed.seenObstacleGuides.filter((k): k is ObstacleGuideKind =>
          VALID_GUIDE_KINDS.has(k as ObstacleGuideKind)
        )
      : [];
    return {
      standardUnlocked: Math.max(1, parsed.standardUnlocked ?? 1),
      standardStars: parsed.standardStars ?? {},
      storyCompleted: Boolean(parsed.storyCompleted),
      hardcoreUnlocked: Math.max(1, parsed.hardcoreUnlocked ?? 1),
      hardcoreStars: parsed.hardcoreStars ?? {},
      hardcoreBestLevel: Math.max(1, parsed.hardcoreBestLevel ?? 1),
      endlessBestLevel: Math.max(0, parsed.endlessBestLevel ?? 0),
      endlessBestStars: Math.max(0, parsed.endlessBestStars ?? 0),
      muted: Boolean(parsed.muted),
      introSeen: Boolean(parsed.introSeen),
      seenObstacleGuides,
    };
  } catch {
    return {
      ...DEFAULT_SAVE,
      standardStars: {},
      hardcoreStars: {},
      seenObstacleGuides: [],
    };
  }
}

export function writeSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}
