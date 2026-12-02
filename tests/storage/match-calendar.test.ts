import { describe, expect, it } from 'vitest';
import { MAX_SAVED_MATCHES, MatchRecord } from '../../lib/storage/match-history';
import {
  buildMonthlyStats,
  getCalendarGridDays,
  getDayColorTier,
  toLocalDateKey,
  toLocalMonthKey,
} from '../../lib/storage/match-calendar';

function makeLocalMatch(
  id: string,
  year: number,
  monthIndex: number,
  day: number,
  hour: number,
  winner: 'Player' | 'AI' | 'Draw'
): MatchRecord {
  const dt = new Date(year, monthIndex, day, hour, 15, 0);
  return {
    id,
    date: dt.toISOString(),
    boardSize: 19,
    playerColor: 'B',
    botRank: '8k',
    result: winner === 'Player' ? 'B+5.5' : winner === 'AI' ? 'W+3.5' : 'Draw',
    winner,
    totalMoves: 180,
    accuracyScore: 88.5,
    sgf: '(;GM[1]FF[4]SZ[19];B[pd];W[dp])',
    winrateHistory: [50],
    scoreLeadHistory: [0],
  };
}

describe('Match Calendar & 100-Game Cap (HIST-CAP-01, HIST-CAL-01)', () => {
  it('sets MAX_SAVED_MATCHES to 100 (HIST-CAP-01)', () => {
    expect(MAX_SAVED_MATCHES).toBe(100);
  });

  it('groups timestamps using local Date components without UTC day drift (HIST-CAL-01)', () => {
    const earlyMorningLocal = new Date(2026, 11, 2, 0, 30, 0);
    expect(toLocalDateKey(earlyMorningLocal.toISOString())).toBe('2026-12-02');
    expect(toLocalMonthKey(earlyMorningLocal.toISOString())).toBe('2026-12');
    expect(toLocalDateKey('invalid-date')).toBe('');
  });

  it('computes day color tiers for win/loss ratios (HIST-CAL-01)', () => {
    expect(getDayColorTier(0, 0, 0)).toBe('none');
    expect(getDayColorTier(3, 0, 3)).toBe('all-win');
    expect(getDayColorTier(2, 1, 3)).toBe('mostly-win');
    expect(getDayColorTier(2, 2, 4)).toBe('even');
    expect(getDayColorTier(1, 2, 3)).toBe('mostly-loss');
    expect(getDayColorTier(0, 2, 2)).toBe('all-loss');
  });

  it('aggregates monthly stats, maxWinStreak, and descending match order (HIST-CAL-01)', () => {
    const matches: MatchRecord[] = [
      // Previous month (should be ignored for Dec 2026)
      makeLocalMatch('nov_1', 2026, 10, 30, 20, 'Player'),
      // Dec 1: W, W, L (streak reaches 2, resets)
      makeLocalMatch('dec_1a', 2026, 11, 1, 10, 'Player'),
      makeLocalMatch('dec_1b', 2026, 11, 1, 12, 'Player'),
      makeLocalMatch('dec_1c', 2026, 11, 1, 14, 'AI'),
      // Dec 2: W, W, W (streak reaches 3)
      makeLocalMatch('dec_2a', 2026, 11, 2, 9, 'Player'),
      makeLocalMatch('dec_2b', 2026, 11, 2, 11, 'Player'),
      makeLocalMatch('dec_2c', 2026, 11, 2, 15, 'Player'),
      // Dec 3: L, L
      makeLocalMatch('dec_3a', 2026, 11, 3, 18, 'AI'),
      makeLocalMatch('dec_3b', 2026, 11, 3, 20, 'AI'),
    ];

    const stats = buildMonthlyStats(matches, 2026, 11);

    expect(stats.monthKey).toBe('2026-12');
    expect(stats.total).toBe(8);
    expect(stats.wins).toBe(5);
    expect(stats.losses).toBe(3);
    expect(stats.winrate).toBe(62.5);
    expect(stats.maxWinStreak).toBe(3);

    // Newest match first
    expect(stats.sortedMatches[0].id).toBe('dec_3b');
    expect(stats.sortedMatches[stats.sortedMatches.length - 1].id).toBe('dec_1a');

    // Day buckets & tiers
    expect(stats.byDate['2026-12-01'].tier).toBe('mostly-win');
    expect(stats.byDate['2026-12-02'].tier).toBe('all-win');
    expect(stats.byDate['2026-12-03'].tier).toBe('all-loss');
  });

  it('builds Sunday-first calendar grid cells for a given month (HIST-CAL-01)', () => {
    const cells = getCalendarGridDays(2026, 11); // Dec 2026 (starts Tuesday)
    expect(cells.length === 35 || cells.length === 42).toBe(true);
    const currentMonthCells = cells.filter((c) => c.isCurrentMonth);
    expect(currentMonthCells).toHaveLength(31);
    expect(currentMonthCells[0].dateKey).toBe('2026-12-01');
    expect(currentMonthCells[30].dateKey).toBe('2026-12-31');
  });
});
