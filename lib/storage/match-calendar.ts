import { MatchRecord } from './match-history';

export type DayColorTier =
  | 'none'
  | 'all-win'
  | 'mostly-win'
  | 'even'
  | 'mostly-loss'
  | 'all-loss';

export interface DayMatchSummary {
  dateKey: string;
  total: number;
  wins: number;
  losses: number;
  draws: number;
  tier: DayColorTier;
  matches: MatchRecord[];
}

export interface MonthlyCalendarStats {
  monthKey: string;
  total: number;
  wins: number;
  losses: number;
  draws: number;
  winrate: number;
  maxWinStreak: number;
  byDate: Record<string, DayMatchSummary>;
  sortedMatches: MatchRecord[];
}

export interface CalendarGridCell {
  dateKey: string;
  dayNumber: number;
  isCurrentMonth: boolean;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Formats an ISO timestamp or Date into a local-timezone YYYY-MM-DD key.
 */
export function toLocalDateKey(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Formats an ISO timestamp or Date into a local-timezone YYYY-MM key.
 */
export function toLocalMonthKey(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

/**
 * Computes visual intensity tier for a calendar day based on wins vs losses.
 */
export function getDayColorTier(wins: number, losses: number, total: number): DayColorTier {
  if (total <= 0) return 'none';
  if (wins === total) return 'all-win';
  if (losses === total) return 'all-loss';
  if (wins > losses) return 'mostly-win';
  if (wins === losses) return 'even';
  return 'mostly-loss';
}

/**
 * Aggregates match records for a specific local year/month, including daily buckets
 * and the longest consecutive win streak within that month.
 */
export function buildMonthlyStats(
  matches: MatchRecord[],
  year: number,
  monthIndex: number
): MonthlyCalendarStats {
  const targetMonthKey = `${year}-${pad2(monthIndex + 1)}`;

  const monthMatches = matches.filter((m) => toLocalMonthKey(m.date) === targetMonthKey);

  // Chronological ascending order for accurate consecutive win-streak calculation
  const chronological = [...monthMatches].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  let wins = 0;
  let losses = 0;
  let draws = 0;
  let currentStreak = 0;
  let maxWinStreak = 0;

  for (const match of chronological) {
    if (match.winner === 'Player') {
      wins += 1;
      currentStreak += 1;
      if (currentStreak > maxWinStreak) {
        maxWinStreak = currentStreak;
      }
    } else if (match.winner === 'AI') {
      losses += 1;
      currentStreak = 0;
    } else {
      draws += 1;
      currentStreak = 0;
    }
  }

  // Descending order (newest first) for display list and day buckets
  const sortedMatches = [...chronological].reverse();
  const byDate: Record<string, DayMatchSummary> = {};

  for (const match of sortedMatches) {
    const key = toLocalDateKey(match.date);
    if (!key) continue;
    if (!byDate[key]) {
      byDate[key] = {
        dateKey: key,
        total: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        tier: 'none',
        matches: [],
      };
    }
    const bucket = byDate[key];
    bucket.total += 1;
    if (match.winner === 'Player') bucket.wins += 1;
    else if (match.winner === 'AI') bucket.losses += 1;
    else bucket.draws += 1;
    bucket.matches.push(match);
  }

  for (const bucket of Object.values(byDate)) {
    bucket.tier = getDayColorTier(bucket.wins, bucket.losses, bucket.total);
  }

  const total = monthMatches.length;
  const decided = wins + losses;
  const winrate = decided > 0 ? Math.round((wins / decided) * 1000) / 10 : 0;

  return {
    monthKey: targetMonthKey,
    total,
    wins,
    losses,
    draws,
    winrate,
    maxWinStreak,
    byDate,
    sortedMatches,
  };
}

/**
 * Generates Sunday-first calendar grid cells (35 or 42 cells) for a given local month.
 */
export function getCalendarGridDays(year: number, monthIndex: number): CalendarGridCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;

  const cells: CalendarGridCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const cellDate = new Date(year, monthIndex, 1 - startWeekday + i);
    cells.push({
      dateKey: toLocalDateKey(cellDate),
      dayNumber: cellDate.getDate(),
      isCurrentMonth: cellDate.getMonth() === monthIndex && cellDate.getFullYear() === year,
    });
  }
  return cells;
}

/**
 * Triggers a browser download for a saved MatchRecord SGF file.
 */
export function downloadMatchSgf(match: MatchRecord): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([match.sgf], { type: 'application/x-go-sgf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gomaster_vs_ai_${match.botRank}_${toLocalDateKey(match.date) || match.date.slice(0, 10)}.sgf`;
  a.click();
  URL.revokeObjectURL(url);
}
