import { describe, expect, it } from 'vitest';
import { getHandicapPoints } from '../../lib/go/handicap';
import {
  createReplaySnapshot,
  reconstructReplaySnapshots,
  restoreReplaySnapshot,
} from '../../lib/go/replay';
import { createHandicapGameState, playMove } from '../../lib/go/rules';
import {
  createSetupGameState,
  extractInitialStones,
  loadSgfScenario,
} from '../../lib/go/setup';
import {
  forkBranch,
  getBranchDisplayState,
  MAIN_TIMELINE_ID,
  resolveMainForkPoint,
} from '../../lib/go/timeline';
import { BLACK, WHITE } from '../../lib/go/types';

describe('Setup Stones & State Propagation (CORE-SETUP-01)', () => {
  it('createSetupGameState places AB/AW stones, deduplicates coordinates, and sets initialTurn', () => {
    const state = createSetupGameState({
      boardSize: 9,
      initialStones: [
        { color: BLACK, point: { x: 2, y: 2 } },
        { color: WHITE, point: { x: 2, y: 2 } }, // overwrites duplicate
        { color: BLACK, point: { x: 3, y: 3 } },
      ],
      initialTurn: WHITE,
    });

    expect(state.board[2][2]).toBe(WHITE);
    expect(state.board[3][3]).toBe(BLACK);
    expect(state.turn).toBe(WHITE);
    expect(state.initialTurn).toBe(WHITE);
    expect(state.initialStones).toHaveLength(2);
    expect(extractInitialStones(state)).toHaveLength(2);
  });

  it('createHandicapGameState populates initialStones and preserves them across playMove and replay', () => {
    const pts = getHandicapPoints(19, 3);
    const initial = createHandicapGameState(19, pts);

    expect(initial.initialTurn).toBe(WHITE);
    expect(initial.initialStones).toHaveLength(3);

    const afterW = playMove(initial, { x: 15, y: 15 }).state;
    const afterB = playMove(afterW, { x: 10, y: 10 }).state;

    expect(afterB.initialStones).toHaveLength(3);
    expect(afterB.initialTurn).toBe(WHITE);

    const snapshots = reconstructReplaySnapshots(initial, afterB.history);
    const restored = restoreReplaySnapshot(snapshots[1], afterB.history, snapshots[0]);

    expect(restored.initialStones).toHaveLength(3);
    expect(restored.initialTurn).toBe(WHITE);
  });

  it('preserves initialStones and initialTurn inside timeline branches (getBranchDisplayState)', () => {
    const setup = createSetupGameState({
      boardSize: 9,
      initialStones: [
        { color: BLACK, point: { x: 1, y: 1 } },
        { color: WHITE, point: { x: 2, y: 1 } },
      ],
      initialTurn: BLACK,
    });

    const m1 = playMove(setup, { x: 4, y: 4 }).state;
    const snapshots = [createReplaySnapshot(setup), createReplaySnapshot(m1)];
    const { forkStep, forkGameState } = resolveMainForkPoint(m1, snapshots, 0);

    const forked = forkBranch({
      branches: [],
      parentId: MAIN_TIMELINE_ID,
      parentStateAtFork: forkGameState,
      forkMoveNumber: forkStep,
      firstMove: { x: 5, y: 5 },
    });
    if (!forked.success) throw new Error('Expected fork to succeed');

    const branchState = getBranchDisplayState(forked.branches[0], 1);
    expect(branchState.initialStones).toHaveLength(2);
    expect(branchState.initialTurn).toBe(BLACK);
  });

  it('loadSgfScenario loads setup stones, initialState, finalState, and metadata', () => {
    const sgf = `(;GM[1]FF[4]SZ[9]PL[W]AB[ba][ca]AW[ab]PB[TestB]PW[TestW];W[bb];B[cc])`;
    const loaded = loadSgfScenario(sgf);

    expect(loaded.success).toBe(true);
    expect(loaded.initialState?.initialTurn).toBe(WHITE);
    expect(loaded.initialState?.initialStones).toHaveLength(3);
    expect(loaded.finalState?.history).toHaveLength(2);
    expect(loaded.finalState?.initialStones).toHaveLength(3);
    expect(loaded.metadata?.playerBlack).toBe('TestB');
  });
});
