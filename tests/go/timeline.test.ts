import { describe, expect, it } from 'vitest';
import { createReplaySnapshot, reconstructReplaySnapshots } from '../../lib/go/replay';
import { createInitialGameState, playMove } from '../../lib/go/rules';
import {
  buildCompositeScoreLeadHistory,
  buildTimelineTreeLayout,
  forkBranch,
  getBranchDisplayState,
  MAIN_TIMELINE_ID,
  MAX_BRANCHES,
  playMoveInBranch,
  resolveMainForkPoint,
  updateBranchEvaluation,
} from '../../lib/go/timeline';
import { BLACK, GameState, WHITE } from '../../lib/go/types';

function playSequence(
  initial: GameState,
  points: Array<{ x: number; y: number } | 'PASS' | 'RESIGN'>
): GameState {
  let state = initial;
  for (const pt of points) {
    const res = playMove(state, pt);
    if (!res.success) {
      throw new Error(`Failed to play sequence move: ${JSON.stringify(pt)}`);
    }
    state = res.state;
  }
  return state;
}

describe('Pure Timeline Branching & Variation Tree (REV-TREE-01)', () => {
  it('forks a playable branch from a historical move preserving captures and Ko state', () => {
    // Build a simple 4-move game ending with a capture
    // Black stones surround White at (0,0): B(1,0), W(0,0), B(5,5), W(6,6), B(0,1) captures W(0,0)
    const initial = createInitialGameState(9);
    const mainState = playSequence(initial, [
      { x: 1, y: 0 }, // 1: B
      { x: 0, y: 0 }, // 2: W
      { x: 5, y: 5 }, // 3: B
      { x: 6, y: 6 }, // 4: W
      { x: 0, y: 1 }, // 5: B captures W at (0,0) -> captures.black = 1
      { x: 4, y: 4 }, // 6: W
      'RESIGN',       // 7: B resigns
    ]);
    const mainSnapshots = reconstructReplaySnapshots(initial, mainState.history);

    // Fork at move 5 (where Black has captured 1 white stone, White to move)
    const { forkStep, forkGameState } = resolveMainForkPoint(mainState, mainSnapshots, 5);
    expect(forkStep).toBe(5);
    expect(forkGameState.isGameOver).toBe(false);
    expect(forkGameState.captures.black).toBe(1);
    expect(forkGameState.turn).toBe(WHITE);

    const forked = forkBranch({
      branches: [],
      parentId: MAIN_TIMELINE_ID,
      parentStateAtFork: forkGameState,
      forkMoveNumber: forkStep,
      forkWinrate: 62,
      forkScoreLead: 4.5,
      firstMove: { x: 2, y: 2 },
    });

    expect(forked.success).toBe(true);
    if (!forked.success) return;

    expect(forked.action).toBe('fork');
    expect(forked.activeBranchId).toBe('branch-1');
    expect(forked.step).toBe(1);
    expect(forked.nextState.captures.black).toBe(1);
    expect(forked.nextState.board[2][2]).toBe(WHITE);
    expect(forked.nextState.history).toHaveLength(6);
    expect(forked.nextState.turn).toBe(BLACK);
  });

  it('resolves post-game live head fork cleanly before resignation move', () => {
    const initial = createInitialGameState(9);
    const mainState = playSequence(initial, [
      { x: 2, y: 2 }, // 1: B
      { x: 6, y: 6 }, // 2: W
      'RESIGN',       // 3: B resigns
    ]);
    const mainSnapshots = reconstructReplaySnapshots(initial, mainState.history);

    const { forkStep, forkGameState } = resolveMainForkPoint(mainState, mainSnapshots, null);
    expect(forkStep).toBe(2);
    expect(forkGameState.isGameOver).toBe(false);
    expect(forkGameState.turn).toBe(BLACK);
  });

  it('enforces Ko restriction inherited from parent timeline into branch', () => {
    // Classic immediate Ko setup on 9x9:
    // B at (1,0), (0,1), (2,1), (1,2) with (1,1) empty; W at (3,0), (4,1), (3,2), (2,1)? Wait:
    // Simpler Ko:
    // B: (1,0), (0,1), (1,2)
    // W: (2,0), (3,1), (2,2), (1,1) -> then B plays (2,1) capturing W(1,1) -> koPoint is (1,1)!
    const initial = createInitialGameState(9);
    const mainState = playSequence(initial, [
      { x: 1, y: 0 }, // 1: B
      { x: 2, y: 0 }, // 2: W
      { x: 0, y: 1 }, // 3: B
      { x: 3, y: 1 }, // 4: W
      { x: 1, y: 2 }, // 5: B
      { x: 2, y: 2 }, // 6: W
      { x: 8, y: 8 }, // 7: B tenuki
      { x: 1, y: 1 }, // 8: W
      { x: 2, y: 1 }, // 9: B captures (1,1), creating Ko restriction at (1,1)
    ]);
    const mainSnapshots = reconstructReplaySnapshots(initial, mainState.history);
    const { forkStep, forkGameState } = resolveMainForkPoint(mainState, mainSnapshots, 9);

    expect(forkGameState.koPoint).toEqual({ x: 1, y: 1 });

    // Trying to immediately recapture Ko at (1,1) in branch must fail
    const koAttempt = forkBranch({
      branches: [],
      parentId: MAIN_TIMELINE_ID,
      parentStateAtFork: forkGameState,
      forkMoveNumber: forkStep,
      firstMove: { x: 1, y: 1 },
    });
    expect(koAttempt.success).toBe(false);
    if (!koAttempt.success) {
      expect(koAttempt.error).toContain('Ko');
    }
  });

  it('supports advancing matching move, sub-branching from earlier step, and switching existing child branch', () => {
    const initial = createInitialGameState(9);
    const mainState = playSequence(initial, [
      { x: 2, y: 2 },
      { x: 6, y: 6 },
    ]);
    const mainSnapshots = reconstructReplaySnapshots(initial, mainState.history);
    const { forkStep, forkGameState } = resolveMainForkPoint(mainState, mainSnapshots, 1);

    // Fork branch-1 at move 1 with W(4,4)
    const f1 = forkBranch({
      branches: [],
      parentId: MAIN_TIMELINE_ID,
      parentStateAtFork: forkGameState,
      forkMoveNumber: forkStep,
      firstMove: { x: 4, y: 4 },
    });
    expect(f1.success).toBe(true);
    if (!f1.success) return;

    // Append B(5,5) at head of branch-1
    const app1 = playMoveInBranch({
      branches: f1.branches,
      activeBranchId: 'branch-1',
      currentStep: 1,
      point: { x: 5, y: 5 },
    });
    expect(app1.success).toBe(true);
    if (!app1.success) return;
    expect(app1.action).toBe('advance' === app1.action ? 'advance' : 'append');
    expect(app1.step).toBe(2);

    // Step back to step 1 in branch-1 and play the SAME move (5,5) -> should advance without creating duplicate branch
    const adv = playMoveInBranch({
      branches: app1.branches,
      activeBranchId: 'branch-1',
      currentStep: 1,
      point: { x: 5, y: 5 },
    });
    expect(adv.success).toBe(true);
    if (!adv.success) return;
    expect(adv.action).toBe('advance');
    expect(adv.step).toBe(2);
    expect(adv.branches).toHaveLength(1);

    // Step back to step 1 in branch-1 and play a DIFFERENT move (3,3) -> should fork sub-branch branch-2!
    const sub = playMoveInBranch({
      branches: adv.branches,
      activeBranchId: 'branch-1',
      currentStep: 1,
      point: { x: 3, y: 3 },
    });
    expect(sub.success).toBe(true);
    if (!sub.success) return;
    expect(sub.action).toBe('fork');
    expect(sub.activeBranchId).toBe('branch-2');
    expect(sub.branches).toHaveLength(2);
    expect(sub.branches[1].parentId).toBe('branch-1');
    expect(sub.branches[1].forkMoveNumber).toBe(2); // move 1 + 1 step in branch-1

    // Reconstructing branch-2 step 0 and step 1 works cleanly
    const b2Step0 = getBranchDisplayState(sub.branches[1], 0);
    expect(b2Step0.board[4][4]).toBe(WHITE);
    expect(b2Step0.board[3][3]).toBe(0);
    const b2Step1 = getBranchDisplayState(sub.branches[1], 1);
    expect(b2Step1.board[3][3]).toBe(BLACK);

    // Playing (3,3) again from branch-1 step 1 switches to existing branch-2
    const sw = playMoveInBranch({
      branches: sub.branches,
      activeBranchId: 'branch-1',
      currentStep: 1,
      point: { x: 3, y: 3 },
    });
    expect(sw.success).toBe(true);
    if (!sw.success) return;
    expect(sw.action).toBe('switch-existing');
    expect(sw.activeBranchId).toBe('branch-2');
  });

  it('caps branch creation at MAX_BRANCHES to prevent memory exhaustion', () => {
    const initial = createInitialGameState(19);
    const mainState = playSequence(initial, [{ x: 3, y: 3 }]);
    const snapshots = [createReplaySnapshot(initial), createReplaySnapshot(mainState)];
    const { forkStep, forkGameState } = resolveMainForkPoint(mainState, snapshots, 1);

    let branches: any[] = [];
    for (let i = 0; i < MAX_BRANCHES; i++) {
      const x = (i % 18) + 1;
      const y = Math.floor(i / 18) + 1;
      const res = forkBranch({
        branches,
        parentId: MAIN_TIMELINE_ID,
        parentStateAtFork: forkGameState,
        forkMoveNumber: forkStep,
        firstMove: { x: x === 3 && y === 3 ? 15 : x, y },
      });
      expect(res.success).toBe(true);
      if (res.success) branches = res.branches;
    }

    const overflow = forkBranch({
      branches,
      parentId: MAIN_TIMELINE_ID,
      parentStateAtFork: forkGameState,
      forkMoveNumber: forkStep,
      firstMove: { x: 16, y: 16 },
    });
    expect(overflow.success).toBe(false);
    if (!overflow.success) {
      expect(overflow.error).toBe('MAX_BRANCHES_REACHED');
    }
  });

  it('builds deterministic 2D SVG tree layout with DFS row ordering and diagonal fork edges', () => {
    const initial = createInitialGameState(9);
    const mainState = playSequence(initial, [
      { x: 2, y: 2 },
      { x: 6, y: 6 },
      { x: 2, y: 6 },
    ]);
    const mainSnapshots = reconstructReplaySnapshots(initial, mainState.history);
    const { forkStep, forkGameState } = resolveMainForkPoint(mainState, mainSnapshots, 1);

    const f1 = forkBranch({
      branches: [],
      parentId: MAIN_TIMELINE_ID,
      parentStateAtFork: forkGameState,
      forkMoveNumber: forkStep,
      firstMove: { x: 4, y: 4 },
    });
    if (!f1.success) throw new Error('Expected fork 1 to succeed');

    const f1Append = playMoveInBranch({
      branches: f1.branches,
      activeBranchId: 'branch-1',
      currentStep: 1,
      point: { x: 5, y: 5 },
    });
    if (!f1Append.success) throw new Error('Expected append to succeed');

    const sub = playMoveInBranch({
      branches: f1Append.branches,
      activeBranchId: 'branch-1',
      currentStep: 1,
      point: { x: 3, y: 3 },
    });
    if (!sub.success) throw new Error('Expected sub-fork to succeed');

    const updated = updateBranchEvaluation(sub.branches, 'branch-2', 1, 71.5, 6.2);
    expect(updated[1].winrateHistory[1]).toBe(71.5);
    expect(updated[1].scoreLeadHistory[1]).toBe(6.2);

    const layout = buildTimelineTreeLayout(
      mainState.history,
      updated,
      'branch-2',
      1
    );

    // Main has 4 nodes (0..3), branch-1 has 2 nodes (col 2,3), branch-2 has 1 node (col 3)
    expect(layout.nodes).toHaveLength(7);
    expect(layout.totalRows).toBe(3);
    expect(layout.maxCol).toBe(3);

    const activeNode = layout.nodes.find(n => n.isActive);
    expect(activeNode).toBeDefined();
    expect(activeNode!.branchId).toBe('branch-2');
    expect(activeNode!.row).toBe(2);
    expect(activeNode!.col).toBe(3);

    const branchEdges = layout.edges.filter(e => e.isBranchEdge);
    expect(branchEdges).toHaveLength(2);
    // Sub-branch edge connects from row 1 (col 2) to row 2 (col 3)
    const subEdge = branchEdges.find(e => e.branchId === 'branch-2');
    expect(subEdge).toBeDefined();
    expect(subEdge!.fromY).toBeLessThan(subEdge!.toY);
    expect(subEdge!.fromX).toBeLessThan(subEdge!.toX);
  });

  it('reconstructs move-indexed scoreLeadHistory across multi-level ancestor sub-branches', () => {
    const initial = createInitialGameState(9);
    const mainState = playSequence(initial, [
      { x: 2, y: 2 }, // 1
      { x: 6, y: 6 }, // 2
    ]);
    const mainSnapshots = reconstructReplaySnapshots(initial, mainState.history);
    const mainScores = [0, 1.2, 0.4]; // indices 0, 1, 2
    const { forkStep, forkGameState } = resolveMainForkPoint(mainState, mainSnapshots, 1);

    // Fork branch-1 at move 1 -> plays move 2 at (4,4)
    const f1 = forkBranch({
      branches: [],
      parentId: MAIN_TIMELINE_ID,
      parentStateAtFork: forkGameState,
      forkMoveNumber: forkStep,
      forkScoreLead: 1.2,
      firstMove: { x: 4, y: 4 },
    });
    if (!f1.success) throw new Error('Expected fork 1');
    let branches = updateBranchEvaluation(f1.branches, 'branch-1', 1, 55, 2.5);

    // Fork sub-branch branch-2 from branch-1 step 1 (global move 2) -> plays move 3 at (5,5)
    const f2 = playMoveInBranch({
      branches,
      activeBranchId: 'branch-1',
      currentStep: 0,
      point: { x: 4, y: 4 },
    });
    if (!f2.success) throw new Error('Expected advance');
    const sub = playMoveInBranch({
      branches: f2.branches,
      activeBranchId: 'branch-1',
      currentStep: 1,
      point: { x: 5, y: 5 },
    });
    if (!sub.success) throw new Error('Expected append');
    const sub2 = playMoveInBranch({
      branches: sub.branches,
      activeBranchId: 'branch-1',
      currentStep: 1,
      point: { x: 3, y: 3 },
    });
    if (!sub2.success) throw new Error('Expected sub-branch');
    branches = updateBranchEvaluation(sub2.branches, 'branch-2', 1, 61, 4.8);

    // Check branch-1 composite scores: [main[0]=0, b1[0]=1.2, b1[1]=2.5, b1[2]=2.5]
    const b1Composite = buildCompositeScoreLeadHistory(mainScores, branches, branches[0]);
    expect(b1Composite.slice(0, 3)).toEqual([0, 1.2, 2.5]);

    // Check branch-2 composite scores: [main[0]=0, b1[0]=1.2, b2[0]=2.5, b2[1]=4.8]
    const b2Composite = buildCompositeScoreLeadHistory(mainScores, branches, branches[1]);
    expect(b2Composite).toEqual([0, 1.2, 2.5, 4.8]);
  });
});
