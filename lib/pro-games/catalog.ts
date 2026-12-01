import catalogData from '../../data/pro-games/catalog.json';
import { loadSgfScenario, LoadedSgfScenario } from '../go/setup';
import { SgfNode } from '../go/sgf-tree';
import { ProGameCategory, ProGameEntry } from './types';

export function getProGamesCatalog(): ProGameEntry[] {
  return catalogData as ProGameEntry[];
}

export function filterProGames(
  games: ProGameEntry[],
  category: ProGameCategory
): ProGameEntry[] {
  if (category === 'all') return games;
  return games.filter((game) => game.category === category);
}

export function getProGameById(id: string): ProGameEntry | undefined {
  return getProGamesCatalog().find((game) => game.id === id);
}

/**
 * Resolves total main-line move count from precomputed metadata or SGF replay fallback.
 */
export function getProGameMoveCount(entry: ProGameEntry): number {
  if (typeof entry.moveCount === 'number' && entry.moveCount >= 0) {
    return entry.moveCount;
  }
  const loaded = loadSgfScenario(entry.sgf);
  return loaded.finalState?.history.length ?? 0;
}

/**
 * Extracts specific game/scenario subtitle without matchup prefix and trailing year.
 * E.g. "AlphaGo vs อี เซดล — เกมที่ 1" -> "เกมที่ 1"
 */
export function extractGameSubtitle(titleTh: string): string {
  const parts = titleTh.split(/\s*[—–-]\s*/);
  const name = parts.length > 1 ? parts.slice(1).join(' — ') : parts[0];
  return name.replace(/\s*\(\d{4}\)$/, '').trim();
}

/**
 * Extracts main-line SGF comments keyed by 0-based move step
 * (0 = root comment, 1..N = move index).
 */
export function extractMainLineComments(root?: SgfNode): Record<number, string> {
  const comments: Record<number, string> = {};
  if (!root) return comments;

  let step = 0;
  let cursor: SgfNode | undefined = root;
  while (cursor) {
    const key = cursor.move ? ++step : 0;
    if (cursor.comment) {
      comments[key] = cursor.comment;
    }
    cursor = cursor.children[0];
  }
  return comments;
}

export interface LoadedProGame {
  entry: ProGameEntry;
  scenario: LoadedSgfScenario;
  commentsByStep: Record<number, string>;
}

export function loadProGameScenario(entry: ProGameEntry): LoadedProGame {
  const scenario = loadSgfScenario(entry.sgf);
  const commentsByStep = extractMainLineComments(scenario.root);
  return {
    entry,
    scenario,
    commentsByStep,
  };
}
