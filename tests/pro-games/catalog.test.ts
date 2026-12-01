import { describe, expect, it } from 'vitest';
import {
  extractMainLineComments,
  filterProGames,
  getProGameById,
  getProGameMoveCount,
  getProGamesCatalog,
  loadProGameScenario,
} from '../../lib/pro-games/catalog';

describe('Pro Games Catalog Integrity (PRO-DATA-01)', () => {
  it('loads all curated Pro/AI games and replays every SGF cleanly via loadSgfScenario', () => {
    const catalog = getProGamesCatalog();
    expect(catalog.length).toBeGreaterThanOrEqual(6);

    for (const entry of catalog) {
      const loaded = loadProGameScenario(entry);
      expect(loaded.scenario.success).toBe(true);
      expect(loaded.scenario.initialState).toBeDefined();
      expect(loaded.scenario.finalState).toBeDefined();
      expect(loaded.scenario.finalState!.history.length).toBeGreaterThanOrEqual(10);
      expect(loaded.scenario.metadata?.playerBlack).toBe(entry.blackPlayer);
      expect(loaded.scenario.metadata?.playerWhite).toBe(entry.whitePlayer);
      expect(loaded.entry.sgf).not.toMatch(/<script/i);
    }
  });

  it('filters catalog entries accurately by category (alphago, shusaku, classic)', () => {
    const catalog = getProGamesCatalog();
    expect(filterProGames(catalog, 'all')).toHaveLength(catalog.length);

    const alphago = filterProGames(catalog, 'alphago');
    expect(alphago.length).toBeGreaterThanOrEqual(2);
    expect(alphago.every((g) => g.category === 'alphago')).toBe(true);

    const shusaku = filterProGames(catalog, 'shusaku');
    expect(shusaku.length).toBeGreaterThanOrEqual(2);
    expect(shusaku.every((g) => g.category === 'shusaku')).toBe(true);

    const classic = filterProGames(catalog, 'classic');
    expect(classic.length).toBeGreaterThanOrEqual(2);
    expect(classic.every((g) => g.category === 'classic')).toBe(true);
  });

  it('extracts sanitized main-line move comments by step index', () => {
    const earReddening = getProGameById('shusaku-ear-reddening-1846');
    expect(earReddening).toBeDefined();

    const loaded = loadProGameScenario(earReddening!);
    const comments = extractMainLineComments(loaded.scenario.root);
    expect(comments[0]).toBeTruthy();
    expect(comments[1]).toBeTruthy();
    expect(comments[127]).toBeTruthy();
  });
});

describe('Pro Games Full-Game 200+ Move Integrity (PRO-DATA-02)', () => {
  it('replays complete historical kifu records including 200+ move games in every category', () => {
    const catalog = getProGamesCatalog();
    expect(catalog.length).toBeGreaterThanOrEqual(8);

    const expectedLengths: Record<string, number> = {
      'alphago-lee-2016-g1': 186,
      'alphago-lee-2016-g2': 211,
      'alphago-lee-2016-g4': 180,
      'alphago-lee-2016-g5': 280,
      'shusaku-ear-reddening-1846': 325,
      'shusaku-sanrensei-classic': 225,
      'go-seigen-shusai-1933': 252,
      'cho-hunhyun-lee-changho-classic': 261,
    };

    for (const [id, expectedMoves] of Object.entries(expectedLengths)) {
      const entry = getProGameById(id);
      expect(entry, `Missing catalog entry: ${id}`).toBeDefined();
      const loaded = loadProGameScenario(entry!);
      expect(loaded.scenario.success).toBe(true);
      expect(loaded.scenario.finalState!.history).toHaveLength(expectedMoves);
      expect(getProGameMoveCount(entry!)).toBe(expectedMoves);
    }

    for (const category of ['alphago', 'shusaku', 'classic'] as const) {
      const has200Plus = filterProGames(catalog, category).some(
        (g) => getProGameMoveCount(g) >= 200
      );
      expect(has200Plus, `Category ${category} must include 200+ move games`).toBe(true);
    }
  });

  it('preserves historical Ear-Reddening Black/White roles and key turning-point Thai comments', () => {
    const earReddening = getProGameById('shusaku-ear-reddening-1846')!;
    expect(earReddening.blackPlayer).toBe('Honinbo Shusaku');
    expect(earReddening.whitePlayer).toBe('Inoue Genan Inseki');
    expect(earReddening.result).toBe('B+2');

    const g4 = loadProGameScenario(getProGameById('alphago-lee-2016-g4')!);
    expect(g4.commentsByStep[78]).toContain('78');

    const goSeigen = loadProGameScenario(getProGameById('go-seigen-shusai-1933')!);
    expect(goSeigen.commentsByStep[5]).toContain('Tengen');
  });
});
