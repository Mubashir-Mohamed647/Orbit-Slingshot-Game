import { describe, expect, it } from 'vitest';
import { buildFirstTimeGuideHtml, buildObstacleGuideHtml, getUnseenObstaclesForLevel } from '../src/guides';
import { CAMPAIGN_LEVELS } from '../src/levels';
import type { LevelDef, ObstacleGuideKind } from '../src/types';

describe('Guide & obstacle pop-up progression', () => {
  it('introduces each new obstacle exactly once across campaign progression', () => {
    const seen: ObstacleGuideKind[] = [];
    const expectedByLevelId: Record<number, ObstacleGuideKind[]> = {
      1: [],
      2: [],
      3: [],
      4: ['dense'],
      5: [],
      6: ['repulsor'],
      7: [],
      8: ['blackhole'],
      9: [],
      10: ['moon'],
      11: [],
      12: ['boss'],
    };

    for (const lvl of CAMPAIGN_LEVELS) {
      const unseen = getUnseenObstaclesForLevel(lvl, seen);
      expect(unseen).toEqual(expectedByLevelId[lvl.id]);
      seen.push(...unseen);
      // Re-checking after marking seen returns none
      expect(getUnseenObstaclesForLevel(lvl, seen)).toEqual([]);
    }
  });

  it('ignores passed Endless obstacles behind the current launchpad', () => {
    const endlessStretch: LevelDef = {
      id: 5,
      name: 'PAD 4',
      subtitle: '',
      worldWidth: 4200,
      worldHeight: 720,
      spawn: { x: 3000, y: 360 },
      freeFloating: false,
      maxLaunchSpeed: 590,
      isEndless: true,
      planets: [
        { id: 'old', kind: 'blackhole', x: 2400, y: 360, radius: 28, gravity: 2.4 },
        { id: 'ahead', kind: 'repulsor', x: 3420, y: 300, radius: 30, gravity: -1.4 },
      ],
      stars: [],
    };

    expect(getUnseenObstaclesForLevel(endlessStretch, [])).toEqual(['repulsor']);
  });

  it('renders first-time briefing and obstacle guide templates cleanly', () => {
    const intro = buildFirstTimeGuideHtml();
    expect(intro).toContain('HOW TO PLAY');
    expect(intro).toContain('btn-intro-launch');

    const popup = buildObstacleGuideHtml('blackhole', true);
    expect(popup).toContain('BLACK HOLE');
    expect(popup).toContain('NEXT');
  });
});
