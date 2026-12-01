import { boardToHash, cloneBoard } from './board';
import { createInitialGameState, playMove } from './rules';
import { parseSgfTree, SgfMetadata, SgfNode } from './sgf-tree';
import {
  BLACK,
  BoardSize,
  GameState,
  InitialStone,
  PlayerColor,
  Point,
  WHITE,
} from './types';

export interface CreateSetupGameStateOptions {
  boardSize?: BoardSize;
  initialStones?: InitialStone[];
  initialTurn?: PlayerColor;
}

/**
 * Initializes a GameState from arbitrary Black/White setup stones (AB/AW) and starting turn (PL).
 * Deduplicates coordinates so later entries overwrite earlier ones cleanly.
 */
export function createSetupGameState(
  options: CreateSetupGameStateOptions = {}
): GameState {
  const { boardSize = 19, initialStones = [], initialTurn = BLACK } = options;
  const base = createInitialGameState(boardSize);
  if (initialStones.length === 0) {
    return {
      ...base,
      turn: initialTurn,
      initialTurn,
    };
  }

  const nextBoard = cloneBoard(base.board);
  const deduped = new Map<string, InitialStone>();

  for (const stone of initialStones) {
    const { x, y } = stone.point;
    if (x < 0 || x >= boardSize || y < 0 || y >= boardSize) continue;
    nextBoard[y][x] = stone.color;
    deduped.set(`${x},${y}`, { color: stone.color, point: { x, y } });
  }

  const normalizedStones = Array.from(deduped.values());
  const hash = boardToHash(nextBoard);

  return {
    ...base,
    board: nextBoard,
    turn: initialTurn,
    initialStones: normalizedStones,
    initialTurn,
    boardHashes: new Set([hash]),
  };
}

/**
 * Extracts initial setup stones from a GameState (falling back to scanning board if history is empty).
 */
export function extractInitialStones(state: GameState): InitialStone[] {
  if (state.initialStones && state.initialStones.length > 0) {
    return state.initialStones;
  }
  if (state.history.length > 0) {
    return [];
  }
  const stones: InitialStone[] = [];
  for (let y = 0; y < state.boardSize; y++) {
    for (let x = 0; x < state.boardSize; x++) {
      const cell = state.board[y][x];
      if (cell === BLACK || cell === WHITE) {
        stones.push({ color: cell, point: { x, y } });
      }
    }
  }
  return stones;
}

export interface LoadedSgfScenario {
  success: boolean;
  initialState?: GameState;
  finalState?: GameState;
  root?: SgfNode;
  metadata?: SgfMetadata;
  error?: string;
}

/**
 * Parses an SGF string into both its setup initialState and replayed main-line finalState
 * for Pro Games, Tsumego, and Positional drills.
 */
export function loadSgfScenario(sgfContent: string): LoadedSgfScenario {
  const parsed = parseSgfTree(sgfContent);
  if (!parsed.success || !parsed.root || !parsed.metadata) {
    return { success: false, error: parsed.error || 'Invalid SGF' };
  }

  const { root, metadata } = parsed;
  const setupStones: InitialStone[] = [
    ...root.addBlack.map((point: Point) => ({ color: BLACK as PlayerColor, point })),
    ...root.addWhite.map((point: Point) => ({ color: WHITE as PlayerColor, point })),
  ];

  const defaultTurn: PlayerColor =
    metadata.initialTurn ??
    (root.addBlack.length >= 2 && root.addWhite.length === 0 ? WHITE : BLACK);

  const initialState = createSetupGameState({
    boardSize: metadata.boardSize,
    initialStones: setupStones,
    initialTurn: defaultTurn,
  });

  let current = initialState;
  let cursor: SgfNode | undefined = root;
  while (cursor) {
    if (cursor.move) {
      if (current.turn !== cursor.move.color) {
        current = { ...current, turn: cursor.move.color };
      }
      const res = cursor.move.point === null
        ? playMove(current, 'PASS')
        : playMove(current, cursor.move.point);
      if (!res.success) {
        return { success: false, error: res.error || 'Invalid SGF move in main line' };
      }
      current = res.state;
    }
    cursor = cursor.children[0];
  }

  return {
    success: true,
    initialState,
    finalState: current,
    root,
    metadata,
  };
}
