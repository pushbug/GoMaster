import { arePointsEqual, boardToHash } from './board';
import { createReplaySnapshot, restoreReplaySnapshot } from './replay';
import { playMove } from './rules';
import {
  BLACK,
  GameState,
  MoveRecord,
  PlayerColor,
  Point,
  ReplaySnapshot,
} from './types';

export const MAIN_TIMELINE_ID = 'main' as const;
export const MAX_BRANCHES = 50;

export interface TimelineBranch {
  id: string;
  label: string;
  parentId: string;
  forkMoveNumber: number;
  baseGameState: GameState;
  moves: MoveRecord[];
  snapshots: ReplaySnapshot[];
  winrateHistory: number[];
  scoreLeadHistory: number[];
  createdAt: number;
}

export interface TreeNodeLayout {
  id: string;
  branchId: string;
  step: number;
  moveNumber: number;
  color: PlayerColor | null;
  coordPoint: Point | null;
  isPass?: boolean;
  isResign?: boolean;
  row: number;
  col: number;
  cx: number;
  cy: number;
  isActive: boolean;
  isForkSource: boolean;
}

export interface TreeEdgeLayout {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  isBranchEdge: boolean;
  branchId: string;
}

export interface TimelineTreeLayout {
  nodes: TreeNodeLayout[];
  edges: TreeEdgeLayout[];
  width: number;
  height: number;
  maxCol: number;
  totalRows: number;
}

export type TimelinePlayOutcome =
  | {
      success: true;
      action: 'advance' | 'switch-existing' | 'append' | 'fork';
      branches: TimelineBranch[];
      activeBranchId: string;
      step: number;
      nextState: GameState;
    }
  | {
      success: false;
      error: string;
    };

const COL_SPACING = 34;
const ROW_SPACING = 32;
const PADDING_X = 22;
const PADDING_Y = 20;

/**
 * Strips game-over flags so a historical or finished position can be explored in a branch.
 */
export function normalizePlayableState(state: GameState): GameState {
  return {
    ...state,
    consecutivePasses: state.consecutivePasses >= 2 ? 0 : state.consecutivePasses,
    isGameOver: false,
    winner: null,
    resignReason: undefined,
  };
}

/**
 * Resolves a safe fork step and playable GameState from the main timeline.
 * If reviewing at the live head after a resignation, steps back before the resign node.
 */
export function resolveMainForkPoint(
  mainGameState: GameState,
  mainSnapshots: ReplaySnapshot[],
  requestedStep: number | null
): { forkStep: number; forkGameState: GameState } {
  const totalMoves = mainGameState.history.length;
  let forkStep: number;

  if (requestedStep === null) {
    const lastMove = mainGameState.history[totalMoves - 1];
    forkStep = lastMove?.isResign ? Math.max(0, totalMoves - 1) : totalMoves;
  } else {
    forkStep = Math.max(0, Math.min(requestedStep, totalMoves));
  }

  if (forkStep >= totalMoves && !mainGameState.history[totalMoves - 1]?.isResign) {
    return {
      forkStep: totalMoves,
      forkGameState: normalizePlayableState(mainGameState),
    };
  }

  const targetSnapshot = mainSnapshots[forkStep];
  const initialSnapshot = mainSnapshots[0];
  if (!targetSnapshot) {
    return {
      forkStep: totalMoves,
      forkGameState: normalizePlayableState(mainGameState),
    };
  }

  const restored = restoreReplaySnapshot(
    targetSnapshot,
    mainGameState.history,
    initialSnapshot ?? targetSnapshot
  );

  return {
    forkStep,
    forkGameState: normalizePlayableState(restored),
  };
}

/**
 * Reconstructs the full playable GameState at a specific step inside a branch,
 * preserving inherited captures, Ko state, and accumulated boardHashes.
 */
export function getBranchDisplayState(
  branch: TimelineBranch,
  step: number
): GameState {
  const clamped = Math.max(0, Math.min(step, branch.moves.length));
  if (clamped === 0) {
    return branch.baseGameState;
  }

  const branchMovesSlice = branch.moves.slice(0, clamped);
  const fullHistory = [...branch.baseGameState.history, ...branchMovesSlice];
  const snapshot = branch.snapshots[clamped];

  if (!snapshot) {
    return branch.baseGameState;
  }

  const boardHashes = new Set<string>(branch.baseGameState.boardHashes);
  boardHashes.add(boardToHash(branch.baseGameState.board));
  for (const move of branchMovesSlice) {
    boardHashes.add(move.boardHash);
  }

  return {
    board: snapshot.board,
    boardSize: snapshot.boardSize,
    turn: snapshot.turn,
    initialStones: branch.baseGameState.initialStones,
    initialTurn: branch.baseGameState.initialTurn,
    captures: snapshot.captures,
    history: fullHistory,
    boardHashes,
    koPoint: snapshot.koPoint,
    lastMove: snapshot.lastMove,
    consecutivePasses: snapshot.consecutivePasses,
    isGameOver: snapshot.isGameOver,
    winner: snapshot.winner,
    resignReason: snapshot.resignReason,
  };
}

function isSameMoveTarget(
  move: MoveRecord | undefined,
  point: Point | 'PASS'
): boolean {
  if (!move || move.isResign) return false;
  if (point === 'PASS') {
    return Boolean(move.isPass || move.point === null);
  }
  return Boolean(move.point && arePointsEqual(move.point, point));
}

function generateNextBranchId(branches: TimelineBranch[]): string {
  let maxId = 0;
  for (const b of branches) {
    const match = /^branch-(\d+)$/.exec(b.id);
    if (match) {
      maxId = Math.max(maxId, parseInt(match[1], 10));
    }
  }
  return `branch-${maxId + 1}`;
}

/**
 * Creates a new branch from a given parent timeline and playable fork state.
 */
export function forkBranch(params: {
  branches: TimelineBranch[];
  parentId: string;
  parentStateAtFork: GameState;
  forkMoveNumber: number;
  forkWinrate?: number;
  forkScoreLead?: number;
  firstMove: Point | 'PASS';
}): TimelinePlayOutcome {
  const {
    branches,
    parentId,
    parentStateAtFork,
    forkMoveNumber,
    forkWinrate = 50,
    forkScoreLead = 0,
    firstMove,
  } = params;

  // Check if an identical child branch already exists at this exact fork point
  const existingChild = branches.find(
    b =>
      b.parentId === parentId &&
      b.forkMoveNumber === forkMoveNumber &&
      isSameMoveTarget(b.moves[0], firstMove)
  );
  if (existingChild) {
    return {
      success: true,
      action: 'switch-existing',
      branches,
      activeBranchId: existingChild.id,
      step: 1,
      nextState: getBranchDisplayState(existingChild, 1),
    };
  }

  if (branches.length >= MAX_BRANCHES) {
    return {
      success: false,
      error: 'MAX_BRANCHES_REACHED',
    };
  }

  const baseState = normalizePlayableState(parentStateAtFork);
  const moveResult = playMove(baseState, firstMove);
  if (!moveResult.success) {
    return {
      success: false,
      error: moveResult.error || 'INVALID_MOVE',
    };
  }

  const nextState = moveResult.state;
  const moveRecord = nextState.history[nextState.history.length - 1];
  const siblingCount = branches.filter(
    b => b.forkMoveNumber === forkMoveNumber
  ).length;
  const label =
    siblingCount > 0
      ? `ทางแยก #${forkMoveNumber} (${siblingCount + 1})`
      : `ทางแยก #${forkMoveNumber}`;

  const newBranch: TimelineBranch = {
    id: generateNextBranchId(branches),
    label,
    parentId,
    forkMoveNumber,
    baseGameState: baseState,
    moves: [moveRecord],
    snapshots: [createReplaySnapshot(baseState), createReplaySnapshot(nextState)],
    winrateHistory: [forkWinrate, forkWinrate],
    scoreLeadHistory: [forkScoreLead, forkScoreLead],
    createdAt: Date.now(),
  };

  return {
    success: true,
    action: 'fork',
    branches: [...branches, newBranch],
    activeBranchId: newBranch.id,
    step: 1,
    nextState,
  };
}

/**
 * Plays a move inside an existing branch at `currentStep`.
 * - Advances if the move matches the next existing move in this branch.
 * - Switches if an existing child sub-branch starts with this move.
 * - Appends if at the head of the branch.
 * - Auto-forks a sub-branch if playing an alternative move from an earlier node in the branch.
 */
export function playMoveInBranch(params: {
  branches: TimelineBranch[];
  activeBranchId: string;
  currentStep: number;
  point: Point | 'PASS';
}): TimelinePlayOutcome {
  const { branches, activeBranchId, currentStep, point } = params;
  const branchIndex = branches.findIndex(b => b.id === activeBranchId);
  if (branchIndex === -1) {
    return { success: false, error: 'BRANCH_NOT_FOUND' };
  }

  const branch = branches[branchIndex];
  const clampedStep = Math.max(0, Math.min(currentStep, branch.moves.length));

  // 1. Matches next move in current branch -> step forward
  if (
    clampedStep < branch.moves.length &&
    isSameMoveTarget(branch.moves[clampedStep], point)
  ) {
    const nextStep = clampedStep + 1;
    return {
      success: true,
      action: 'advance',
      branches,
      activeBranchId,
      step: nextStep,
      nextState: getBranchDisplayState(branch, nextStep),
    };
  }

  const currentGlobalMove = branch.forkMoveNumber + clampedStep;
  const currentState = getBranchDisplayState(branch, clampedStep);

  // 2. Not at branch head (or at fork step 0) -> check child sub-branch or fork new sub-branch
  if (clampedStep < branch.moves.length) {
    return forkBranch({
      branches,
      parentId: activeBranchId,
      parentStateAtFork: currentState,
      forkMoveNumber: currentGlobalMove,
      forkWinrate: branch.winrateHistory[clampedStep] ?? 50,
      forkScoreLead: branch.scoreLeadHistory[clampedStep] ?? 0,
      firstMove: point,
    });
  }

  // 3. At branch head -> append move cleanly with full Go rules
  const playable = normalizePlayableState(currentState);
  const moveResult = playMove(playable, point);
  if (!moveResult.success) {
    return {
      success: false,
      error: moveResult.error || 'INVALID_MOVE',
    };
  }

  const nextState = moveResult.state;
  const moveRecord = nextState.history[nextState.history.length - 1];
  const prevWinrate = branch.winrateHistory[branch.winrateHistory.length - 1] ?? 50;
  const prevScoreLead = branch.scoreLeadHistory[branch.scoreLeadHistory.length - 1] ?? 0;

  const updatedBranch: TimelineBranch = {
    ...branch,
    moves: [...branch.moves, moveRecord],
    snapshots: [...branch.snapshots, createReplaySnapshot(nextState)],
    winrateHistory: [...branch.winrateHistory, prevWinrate],
    scoreLeadHistory: [...branch.scoreLeadHistory, prevScoreLead],
  };

  const nextBranches = branches.slice();
  nextBranches[branchIndex] = updatedBranch;

  return {
    success: true,
    action: 'append',
    branches: nextBranches,
    activeBranchId,
    step: updatedBranch.moves.length,
    nextState,
  };
}

/**
 * Updates cached winrate & scoreLead for a specific move step inside a branch.
 */
export function updateBranchEvaluation(
  branches: TimelineBranch[],
  branchId: string,
  step: number,
  winrate: number,
  scoreLead: number
): TimelineBranch[] {
  const index = branches.findIndex(b => b.id === branchId);
  if (index === -1) return branches;

  const branch = branches[index];
  if (step < 0 || step >= branch.snapshots.length) return branches;

  const nextWinrate = branch.winrateHistory.slice();
  const nextScoreLead = branch.scoreLeadHistory.slice();
  nextWinrate[step] = winrate;
  nextScoreLead[step] = scoreLead;

  const nextBranches = branches.slice();
  nextBranches[index] = {
    ...branch,
    winrateHistory: nextWinrate,
    scoreLeadHistory: nextScoreLead,
  };
  return nextBranches;
}

/**
 * Computes 2D coordinates for a KifuArchive-style SVG Variation Tree Graph
 * in deterministic depth-first order so sub-branches nest neatly beneath parents.
 */
export function buildTimelineTreeLayout(
  mainHistory: MoveRecord[],
  branches: TimelineBranch[],
  activeBranchId: string,
  activeStep: number
): TimelineTreeLayout {
  const nodes: TreeNodeLayout[] = [];
  const edges: TreeEdgeLayout[] = [];
  const rowByBranchId = new Map<string, number>([[MAIN_TIMELINE_ID, 0]]);
  const forkSourceSet = new Set<string>(
    branches.map(b => `${b.parentId}:${b.forkMoveNumber}`)
  );

  // 1. Main Timeline (Row 0)
  const mainNodeCount = mainHistory.length;
  for (let i = 0; i <= mainNodeCount; i++) {
    const move = i > 0 ? mainHistory[i - 1] : null;
    const cx = PADDING_X + i * COL_SPACING;
    const cy = PADDING_Y;

    nodes.push({
      id: `${MAIN_TIMELINE_ID}-${i}`,
      branchId: MAIN_TIMELINE_ID,
      step: i,
      moveNumber: i,
      color: move ? move.color : null,
      coordPoint: move ? move.point : null,
      isPass: move?.isPass,
      isResign: move?.isResign,
      row: 0,
      col: i,
      cx,
      cy,
      isActive: activeBranchId === MAIN_TIMELINE_ID && activeStep === i,
      isForkSource: forkSourceSet.has(`${MAIN_TIMELINE_ID}:${i}`),
    });

    if (i > 0) {
      edges.push({
        id: `edge-${MAIN_TIMELINE_ID}-${i}`,
        fromX: PADDING_X + (i - 1) * COL_SPACING,
        fromY: PADDING_Y,
        toX: cx,
        toY: cy,
        isBranchEdge: false,
        branchId: MAIN_TIMELINE_ID,
      });
    }
  }

  let maxCol = mainNodeCount;
  let nextRow = 1;

  // Depth-first traversal so child sub-branches appear right below their parent branch
  const childrenByParent = new Map<string, TimelineBranch[]>();
  for (const branch of branches) {
    const list = childrenByParent.get(branch.parentId) ?? [];
    list.push(branch);
    childrenByParent.set(branch.parentId, list);
  }

  const orderedBranches: TimelineBranch[] = [];
  const visit = (parentId: string) => {
    const children = childrenByParent.get(parentId) ?? [];
    for (const child of children) {
      orderedBranches.push(child);
      visit(child.id);
    }
  };
  visit(MAIN_TIMELINE_ID);

  // Append any orphan branches safely if parent was removed
  for (const b of branches) {
    if (!orderedBranches.includes(b)) {
      orderedBranches.push(b);
    }
  }

  for (const branch of orderedBranches) {
    const row = nextRow++;
    rowByBranchId.set(branch.id, row);

    const parentRow = rowByBranchId.get(branch.parentId) ?? 0;
    const forkCol = branch.forkMoveNumber;
    const forkX = PADDING_X + forkCol * COL_SPACING;
    const forkY = PADDING_Y + parentRow * ROW_SPACING;
    const branchY = PADDING_Y + row * ROW_SPACING;

    for (let i = 0; i < branch.moves.length; i++) {
      const move = branch.moves[i];
      const step = i + 1;
      const col = forkCol + step;
      const cx = PADDING_X + col * COL_SPACING;
      maxCol = Math.max(maxCol, col);

      nodes.push({
        id: `${branch.id}-${step}`,
        branchId: branch.id,
        step,
        moveNumber: move.moveNumber,
        color: move.color,
        coordPoint: move.point,
        isPass: move.isPass,
        isResign: move.isResign,
        row,
        col,
        cx,
        cy: branchY,
        isActive: activeBranchId === branch.id && activeStep === step,
        isForkSource: forkSourceSet.has(`${branch.id}:${move.moveNumber}`),
      });

      if (i === 0) {
        edges.push({
          id: `edge-${branch.id}-fork`,
          fromX: forkX,
          fromY: forkY,
          toX: cx,
          toY: branchY,
          isBranchEdge: true,
          branchId: branch.id,
        });
      } else {
        const prevX = PADDING_X + (col - 1) * COL_SPACING;
        edges.push({
          id: `edge-${branch.id}-${step}`,
          fromX: prevX,
          fromY: branchY,
          toX: cx,
          toY: branchY,
          isBranchEdge: false,
          branchId: branch.id,
        });
      }
    }
  }

  const totalRows = nextRow;
  const maxRow = Math.max(0, totalRows - 1);

  return {
    nodes,
    edges,
    width: Math.max(260, PADDING_X * 2 + maxCol * COL_SPACING),
    height: Math.max(72, PADDING_Y * 2 + maxRow * ROW_SPACING),
    maxCol,
    totalRows,
  };
}

export function getBranchForkSummary(
  branch: TimelineBranch
): { forkMoveNumber: number; length: number } {
  return {
    forkMoveNumber: branch.forkMoveNumber,
    length: branch.moves.length,
  };
}

/**
 * Reconstructs a move-indexed scoreLeadHistory array from Main through all
 * ancestor branches down to `activeBranch` so move score deltas remain accurate
 * at any sub-branch depth.
 */
export function buildCompositeScoreLeadHistory(
  mainScoreLeadHistory: number[],
  branches: TimelineBranch[],
  activeBranch: TimelineBranch | null
): number[] {
  if (!activeBranch) return mainScoreLeadHistory;

  const byId = new Map<string, TimelineBranch>(branches.map(b => [b.id, b]));
  const chain: TimelineBranch[] = [];
  const visited = new Set<string>();

  let current: TimelineBranch | undefined = activeBranch;
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    chain.unshift(current);
    current = current.parentId === MAIN_TIMELINE_ID ? undefined : byId.get(current.parentId);
  }

  if (chain.length === 0) return mainScoreLeadHistory;

  const rootFork = chain[0].forkMoveNumber;
  const combined: number[] = mainScoreLeadHistory.slice(0, rootFork);

  for (let i = 0; i < chain.length; i++) {
    const branch = chain[i];
    const nextBranch = chain[i + 1];
    if (nextBranch) {
      const count = Math.max(0, nextBranch.forkMoveNumber - branch.forkMoveNumber);
      combined.push(...branch.scoreLeadHistory.slice(0, count));
    } else {
      combined.push(...branch.scoreLeadHistory);
    }
  }

  return combined;
}
