'use client';

import React from 'react';
import { CandidateExplanation } from '@/lib/coach/gemini-coach';
import { CandidateMoveEvaluation } from '@/lib/engine/types';
import { Point } from '@/lib/go/types';
import { Eye, Loader2, Sparkles } from 'lucide-react';

export interface CandidateMovesCardProps {
  candidates: CandidateMoveEvaluation[];
  explanations?: CandidateExplanation[];
  onSelectMove?: (coord: string, point: Point) => void;
  onHoverMove?: (coord: string | null) => void;
  onPreviewVariation?: (pv: string[] | null) => void;
  activePreviewPv?: string[] | null;
  isAiThinking?: boolean;
  compact?: boolean;
  className?: string;
}

export const CandidateMovesCard: React.FC<CandidateMovesCardProps> = ({
  candidates = [],
  explanations = [],
  onSelectMove,
  onHoverMove,
  onPreviewVariation,
  activePreviewPv = null,
  isAiThinking = false,
  compact = false,
  className = '',
}) => {
  const cleanThaiTag = (raw: string): string => {
    return raw
      .replace(/ทางเลือก\s*\d*[:\s]*/g, '')
      .replace(/\s*\([A-Za-z\s]+\)/g, '')
      .trim();
  };

  const getMoveTag = (rank: number, exp?: CandidateExplanation) => {
    const fallbackLabel =
      rank === 1
        ? '⭐ ดีที่สุด'
        : rank === 2
        ? '🏃 เน้นหนาแน่น'
        : '⚔️ บุกชิงแต้ม';

    const badgeClass =
      rank === 1
        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
        : rank === 2
        ? 'bg-sky-500/10 text-sky-400 border-sky-500/30'
        : 'bg-amber-500/10 text-amber-400 border-amber-500/30';

    if (exp?.tagThai) {
      const cleaned = cleanThaiTag(exp.tagThai);
      return {
        label: cleaned || fallbackLabel,
        badgeClass,
      };
    }
    return {
      label: fallbackLabel,
      badgeClass,
    };
  };

  const topThree = candidates.slice(0, 3);

  return (
    <div
      className={`rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 flex flex-col shrink-0 h-[178px] p-2.5 gap-1.5 ${className}`}
      data-testid="candidate-moves-card"
    >
      {/* Header with Persistent Height and Non-Shifting Thinking State */}
      <div className="flex items-center justify-between pb-1 border-b border-zinc-800/70 h-[26px] shrink-0">
        <div className="flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider text-amber-400">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>3 ทางเลือกหมากแนะนำ (KataGo)</span>
        </div>
        {isAiThinking ? (
          <div
            className="flex items-center gap-1.5 text-xs text-amber-300 font-medium animate-pulse"
            data-testid="candidate-thinking-state"
          >
            <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />
            <span>คู่ต่อสู้กำลังเดินหมาก...</span>
          </div>
        ) : (
          <span className="text-[11px] text-zinc-400 font-mono">คลิกเดิน / ชี้ดูสายหมาก</span>
        )}
      </div>

      {/* Candidate List - Reserved fixed 3-slot height */}
      {topThree.length === 0 ? (
        <div className="h-[126px] shrink-0 rounded-xl bg-zinc-950/40 border border-zinc-800/60 text-center text-xs text-zinc-500 italic flex items-center justify-center">
          {isAiThinking ? 'กำลังวิเคราะห์ตัวเลือกกลยุทธ์...' : 'เดินหมากเพื่อดู 3 ตัวเลือกกลยุทธ์จาก KataGo'}
        </div>
      ) : (
        <div
          className={`flex flex-col gap-1.5 h-[126px] shrink-0 transition-opacity duration-200 ${
            isAiThinking ? 'opacity-60 pointer-events-none select-none' : ''
          }`}
        >
          {[0, 1, 2].map(slotIdx => {
            const move = topThree[slotIdx];
            if (!move) {
              return (
                <div
                  key={`candidate-slot-empty-${slotIdx}`}
                  className="rounded-xl border border-dashed border-zinc-800/60 bg-zinc-950/20 px-2.5 py-1.5 flex items-center justify-between text-zinc-600 text-xs h-[36px] shrink-0"
                >
                  <span className="font-mono text-[11px] text-zinc-600">-</span>
                  <span className="text-[11px] text-zinc-600">ไม่มีทางเลือกเพิ่มเติม</span>
                </div>
              );
            }

            const exp =
              explanations.find(
                e => e.coord.toUpperCase() === move.coord.toUpperCase()
              ) || explanations[slotIdx];
            const tag = getMoveTag(slotIdx + 1, exp);
            const isLeadPositive = move.scoreLead >= 0;
            const isPreviewingThis =
              activePreviewPv &&
              move.pv &&
              move.pv.length > 0 &&
              activePreviewPv[0] === move.pv[0];

            return (
              <div
                key={`${move.coord}-${slotIdx}`}
                className="rounded-xl bg-zinc-950/60 border border-zinc-800/80 hover:border-amber-500/40 transition-all flex items-center justify-between gap-2 px-2.5 py-1.5 group h-[36px] shrink-0"
                data-testid="candidate-move-item"
              >
                {/* Left: Move Coord + Thai Tag */}
                <button
                  type="button"
                  disabled={isAiThinking}
                  onClick={() => {
                    if (move.point) {
                      onSelectMove?.(move.coord, move.point);
                    }
                  }}
                  onMouseEnter={() => onHoverMove?.(move.coord)}
                  onMouseLeave={() => onHoverMove?.(null)}
                  className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700/80 flex items-center justify-center font-mono font-bold text-xs text-amber-300 shrink-0 group-hover:scale-105 transition-transform">
                    {move.coord}
                  </div>
                  <span
                    className={`min-w-0 text-[11px] px-2 py-0.5 rounded-md border font-medium truncate ${tag.badgeClass}`}
                  >
                    {tag.label}
                  </span>
                </button>

                {/* Right: Percent, Score Lead, Eye Icon Button */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs font-semibold text-emerald-400">
                    {`${move.winrate}%`}
                  </span>
                  <span
                    className={`font-mono text-[11px] ${
                      isLeadPositive ? 'text-zinc-300' : 'text-rose-400'
                    }`}
                  >
                    {isLeadPositive ? `+${move.scoreLead}` : move.scoreLead} แต้ม
                  </span>

                  {move.pv && move.pv.length > 0 ? (
                    <button
                      type="button"
                      disabled={isAiThinking}
                      onClick={() =>
                        onPreviewVariation?.(isPreviewingThis ? null : move.pv)
                      }
                      onMouseEnter={() => onPreviewVariation?.(move.pv)}
                      onMouseLeave={() => onPreviewVariation?.(null)}
                      className={`p-1 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                        isPreviewingThis
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-amber-300 hover:border-zinc-700'
                      }`}
                      data-testid="candidate-pv-preview-btn"
                      title="ดูสายหมากจำลองบนกระดาน"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <div className="w-6 h-6" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
