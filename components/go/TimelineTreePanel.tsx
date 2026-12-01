'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Bot, CornerDownLeft, GitBranch, Loader2, Trash2 } from 'lucide-react';
import {
  buildTimelineTreeLayout,
  MAIN_TIMELINE_ID,
  TimelineBranch,
} from '@/lib/go/timeline';
import { BLACK, MoveRecord } from '@/lib/go/types';

export interface TimelineTreePanelProps {
  mainHistory: MoveRecord[];
  branches: TimelineBranch[];
  activeBranchId: string;
  activeStep: number;
  isReviewing: boolean;
  isGameOver?: boolean;
  isAiThinking?: boolean;
  isBranchAiReplying?: boolean;
  onSelectNode: (branchId: string, step: number) => void;
  onReturnToMain: () => void;
  onBotReplyInBranch: () => void;
  onClearBranches: () => void;
  className?: string;
}

export const TimelineTreePanel: React.FC<TimelineTreePanelProps> = ({
  mainHistory,
  branches,
  activeBranchId,
  activeStep,
  isReviewing,
  isGameOver = false,
  isAiThinking = false,
  isBranchAiReplying = false,
  onSelectNode,
  onReturnToMain,
  onBotReplyInBranch,
  onClearBranches,
  className = '',
}) => {
  const activeNodeRef = useRef<SVGGElement | null>(null);

  const isBranchActive = activeBranchId !== MAIN_TIMELINE_ID;
  const activeBranch = useMemo(
    () => branches.find(b => b.id === activeBranchId) ?? null,
    [branches, activeBranchId]
  );

  const layout = useMemo(
    () =>
      buildTimelineTreeLayout(
        mainHistory,
        branches,
        activeBranchId,
        activeStep
      ),
    [mainHistory, branches, activeBranchId, activeStep]
  );

  useEffect(() => {
    if (activeNodeRef.current && typeof activeNodeRef.current.scrollIntoView === 'function') {
      activeNodeRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [activeBranchId, activeStep, branches.length]);

  const canAiReply =
    !isAiThinking &&
    !isBranchAiReplying &&
    (isBranchActive || isReviewing || isGameOver);

  const badgeText = isBranchActive && activeBranch
    ? `${activeBranch.label} (+${activeBranch.moves.length})`
    : isReviewing
    ? `เส้นหลัก (#${activeStep})`
    : 'เส้นหลัก';

  return (
    <div
      data-testid="timeline-tree-panel"
      className={`rounded-xl bg-zinc-900 border border-zinc-800 p-2.5 flex flex-col gap-2 min-w-0 ${className}`}
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 min-w-0 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <GitBranch className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-xs font-bold text-zinc-200 truncate">
            แผนผังทางแยก
          </span>
          <span
            data-testid="active-branch-badge"
            className={`text-[11px] px-1.5 py-0.5 rounded font-mono truncate ${
              isBranchActive
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold'
                : 'bg-zinc-800 text-zinc-400'
            }`}
          >
            {badgeText}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onBotReplyInBranch}
            disabled={!canAiReply}
            data-testid="btn-branch-ai-reply"
            title="ให้ AI KataGo ช่วยเดินหมากโต้ตอบ 1 ตาในทางแยก"
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/70 text-[11px] font-medium text-amber-300 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            {isBranchAiReplying ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Bot className="w-3 h-3" />
            )}
            <span>AI ตอบ 1 ตา</span>
          </button>

          {(isBranchActive || isReviewing) && (
            <button
              type="button"
              onClick={onReturnToMain}
              data-testid="btn-return-main"
              title="กลับสู่กระดานหลัก (Main Timeline)"
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-[11px] font-semibold text-amber-300 transition-colors cursor-pointer"
            >
              <CornerDownLeft className="w-3 h-3" />
              <span>กลับเส้นหลัก</span>
            </button>
          )}

          {branches.length > 0 && (
            <button
              type="button"
              onClick={onClearBranches}
              data-testid="btn-clear-branches"
              title="ล้างทางแยกทดลองทั้งหมด"
              className="p-1 rounded-lg text-zinc-400 hover:text-rose-300 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable SVG Tree Viewport */}
      <div className="min-h-0 flex-1 overflow-x-auto overflow-y-auto overscroll-contain rounded-lg bg-zinc-950/60 border border-zinc-800/80">
        <svg
          data-testid="timeline-svg-graph"
          width={layout.width}
          height={layout.height}
          className="block select-none"
        >
          {/* Connector Lines */}
          {layout.edges.map(edge => (
            <line
              key={edge.id}
              x1={edge.fromX}
              y1={edge.fromY}
              x2={edge.toX}
              y2={edge.toY}
              stroke={edge.isBranchEdge ? '#f59e0b' : '#a1a1aa'}
              strokeWidth={edge.isBranchEdge ? 2 : 1.75}
              strokeOpacity={edge.isBranchEdge ? 0.85 : 0.65}
            />
          ))}

          {/* Interactive Move Nodes */}
          {layout.nodes.map(node => {
            const isBlack = node.color === BLACK;
            const isStart = node.color === null;
            const label = node.isResign
              ? 'R'
              : node.isPass
              ? 'P'
              : `${node.moveNumber}`;

            return (
              <g
                key={node.id}
                ref={node.isActive ? activeNodeRef : null}
                data-testid={`timeline-node-${node.branchId}-${node.step}`}
                onClick={() => onSelectNode(node.branchId, node.step)}
                className="cursor-pointer"
              >
                <title>
                  {node.branchId === MAIN_TIMELINE_ID
                    ? `เส้นหลัก ตาที่ #${node.moveNumber}`
                    : `ทางแยก ตาที่ #${node.moveNumber}`}
                </title>

                {node.isActive && (
                  <circle
                    cx={node.cx}
                    cy={node.cy}
                    r={13}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                  />
                )}

                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r={10.5}
                  fill={
                    isStart
                      ? '#3f3f46'
                      : isBlack
                      ? '#18181b'
                      : '#f4f4f5'
                  }
                  stroke={
                    node.isForkSource
                      ? '#f59e0b'
                      : isStart
                      ? '#71717a'
                      : isBlack
                      ? '#71717a'
                      : '#a1a1aa'
                  }
                  strokeWidth={node.isForkSource ? 1.8 : 1.2}
                />

                <text
                  x={node.cx}
                  y={node.cy + 0.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={label.length >= 3 ? '7.5' : '9'}
                  fontWeight="700"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fill={isStart ? '#e4e4e7' : isBlack ? '#f4f4f5' : '#18181b'}
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
