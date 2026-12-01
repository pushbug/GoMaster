import { createInitialGameState, playMove } from './rules';
import {
  MAX_SGF_BYTES,
  parseSgfTree,
  SgfMetadata,
  SgfNode,
  SgfParseResult,
} from './sgf-tree';
import { BLACK, BoardSize, GameState, Point, WHITE } from './types';

export { parseSgfTree, sanitizeSgfText, MAX_SGF_BYTES, MAX_SGF_DEPTH } from './sgf-tree';
export type { SgfMetadata, SgfNode, SgfParseResult } from './sgf-tree';

/**
 * Converts Point {x, y} to 2-letter SGF coordinate (e.g. {x:0, y:0} -> "aa")
 */
export function pointToSgf(point: Point | null): string {
  if (!point) return '';
  const xChar = String.fromCharCode('a'.charCodeAt(0) + point.x);
  const yChar = String.fromCharCode('a'.charCodeAt(0) + point.y);
  return `${xChar}${yChar}`;
}

/**
 * Converts 2-letter SGF coordinate to Point {x, y}
 */
export function sgfToPoint(sgfCoord: string, size: BoardSize): Point | null {
  if (!sgfCoord || sgfCoord.length !== 2) return null;
  // Handle pass in SGF (empty or 'tt' for 19x19)
  if (sgfCoord === 'tt' && size <= 19) return null;

  const x = sgfCoord.charCodeAt(0) - 'a'.charCodeAt(0);
  const y = sgfCoord.charCodeAt(1) - 'a'.charCodeAt(0);

  if (x < 0 || x >= size || y < 0 || y >= size) return null;
  return { x, y };
}

/**
 * Serializes a GameState history into standard SGF text
 */
export function exportToSgf(gameState: GameState, playerBlack = 'Black', playerWhite = 'White'): string {
  const dateStr = new Date().toISOString().slice(0, 10);
  let sgf = `(;GM[1]FF[4]CA[UTF-8]AP[GoMaster:1.0]SZ[${gameState.boardSize}]KM[6.5]RU[Japanese]`;
  sgf += `PW[${playerWhite}]PB[${playerBlack}]DT[${dateStr}]\n`;

  for (const record of gameState.history) {
    const colorTag = record.color === BLACK ? 'B' : 'W';
    if (record.isResign) {
      // SGF does not record resign as a move, but in game result (RE)
      continue;
    }
    const coord = pointToSgf(record.point);
    sgf += `;${colorTag}[${coord}]`;
  }

  sgf += ')';
  return sgf;
}

/**
 * Parses an SGF string and replays its main line into a GameState
 */
export function importFromSgf(sgfContent: string): {
  success: boolean;
  state?: GameState;
  metadata?: SgfMetadata;
  error?: string;
} {
  try {
    if (typeof sgfContent !== 'string' || !sgfContent.trim()) {
      return { success: true, state: createInitialGameState(19) };
    }

    if (new TextEncoder().encode(sgfContent).length > MAX_SGF_BYTES) {
      return {
        success: false,
        error: `SGF exceeds maximum allowed size of ${MAX_SGF_BYTES} bytes`,
      };
    }

    // Preserve graceful recovery for non-SGF plain text strings without game tree syntax
    if (!sgfContent.includes('(')) {
      return { success: true, state: createInitialGameState(19) };
    }

    const parsed = parseSgfTree(sgfContent);
    if (!parsed.success || !parsed.root || !parsed.metadata) {
      return { success: false, error: parsed.error || 'Failed to parse SGF tree' };
    }

    let state = createInitialGameState(parsed.metadata.boardSize);

    // Apply root setup stones if present (AB / AW)
    if (parsed.root.addBlack.length > 0 || parsed.root.addWhite.length > 0) {
      const nextBoard = state.board.map(row => [...row]);
      for (const pt of parsed.root.addBlack) {
        nextBoard[pt.y][pt.x] = BLACK;
      }
      for (const pt of parsed.root.addWhite) {
        nextBoard[pt.y][pt.x] = WHITE;
      }
      state = {
        ...state,
        board: nextBoard,
        initialStones: [
          ...parsed.root.addBlack.map(point => ({ color: BLACK, point })),
          ...parsed.root.addWhite.map(point => ({ color: WHITE, point })),
        ],
        initialTurn: parsed.metadata.initialTurn ?? (parsed.root.addBlack.length >= 2 && parsed.root.addWhite.length === 0 ? WHITE : BLACK),
        turn: parsed.metadata.initialTurn ?? (parsed.root.addBlack.length >= 2 && parsed.root.addWhite.length === 0 ? WHITE : BLACK),
      };
    } else if (parsed.metadata.initialTurn) {
      state = {
        ...state,
        turn: parsed.metadata.initialTurn,
        initialTurn: parsed.metadata.initialTurn,
      };
    }

    // Replay only the main line (first child at each branch)
    let cursor: SgfNode | undefined = parsed.root;
    while (cursor) {
      if (cursor.move) {
        const expectedColor = cursor.move.color;
        if (state.turn !== expectedColor) {
          state = { ...state, turn: expectedColor };
        }

        if (cursor.move.point === null) {
          const result = playMove(state, 'PASS');
          if (result.success) state = result.state;
        } else {
          const result = playMove(state, cursor.move.point);
          if (result.success) {
            state = result.state;
          } else {
            const coordStr = pointToSgf(cursor.move.point);
            return { success: false, error: `Invalid SGF move at ${coordStr}: ${result.error}` };
          }
        }
      }
      cursor = cursor.children[0];
    }

    return { success: true, state, metadata: parsed.metadata };
  } catch (err) {
    return { success: false, error: `Failed to parse SGF: ${String(err)}` };
  }
}
