'use client';

import React from 'react';
import { BookOpen, ChevronDown, Trophy } from 'lucide-react';
import { extractGameSubtitle } from '@/lib/pro-games/catalog';
import { ProGameCategory, ProGameEntry } from '@/lib/pro-games/types';

interface ProGameSelectorPanelProps {
  games: ProGameEntry[];
  selectedGameId: string;
  activeCategory: ProGameCategory;
  onSelectCategory: (category: ProGameCategory) => void;
  onSelectGame: (game: ProGameEntry) => void;
}

const CATEGORY_OPTIONS: { id: ProGameCategory; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด (All)' },
  { id: 'alphago', label: 'AlphaGo vs Lee Sedol (2016)' },
  { id: 'alphago-2017', label: 'AlphaGo Master / Ke Jie (2017)' },
  { id: 'shusaku', label: 'Honinbo Shusaku' },
  { id: 'classic', label: '9-Dan Classics' },
  { id: 'modern', label: 'Modern Pro & Legends' },
];

export function ProGameSelectorPanel({
  games,
  selectedGameId,
  activeCategory,
  onSelectCategory,
  onSelectGame,
}: ProGameSelectorPanelProps) {
  return (
    <section
      data-testid="pro-game-selector"
      className="rounded-xl border border-zinc-800 bg-zinc-900 p-3 flex flex-col gap-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-200">
          <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>คลังหมากระดับโปร & AI</span>
        </div>
        <span className="text-[11px] font-mono text-zinc-500">
          {games.length} เกม
        </span>
      </div>

      {/* Category Filter Dropdown */}
      <div className="relative">
        <label htmlFor="pro-game-category-select" className="sr-only">
          เลือกหมวดหมู่เกมโปร
        </label>
        <select
          id="pro-game-category-select"
          data-testid="pro-game-category-select"
          value={activeCategory}
          onChange={(e) => onSelectCategory(e.target.value as ProGameCategory)}
          className="w-full appearance-none rounded-lg bg-zinc-950 border border-zinc-800 pl-2.5 pr-8 py-1.5 text-xs font-semibold text-zinc-200 focus:outline-none focus:border-amber-500/60 cursor-pointer"
        >
          {CATEGORY_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
      </div>

      {/* Scrollable Game List */}
      <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto pr-0.5">
        {games.map((game) => {
          const isSelected = game.id === selectedGameId;
          return (
            <button
              key={game.id}
              type="button"
              data-testid={`pro-game-item-${game.id}`}
              onClick={() => onSelectGame(game)}
              className={`w-full text-left rounded-lg p-2.5 border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-amber-500/10 border-amber-500/50 text-zinc-100'
                  : 'bg-zinc-950/60 border-zinc-800/80 hover:border-zinc-700 text-zinc-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 text-xs font-semibold leading-snug text-zinc-100">
                  <span className="inline-flex items-center gap-1 min-w-0 truncate">
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-950 border border-zinc-400 shrink-0" />
                    <span className="truncate">
                      {game.blackPlayer} ({game.blackRank})
                    </span>
                  </span>
                  <span className="text-zinc-500 font-normal shrink-0">vs</span>
                  <span className="inline-flex items-center gap-1 min-w-0 truncate">
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-100 border border-zinc-400 shrink-0" />
                    <span className="truncate">
                      {game.whitePlayer} ({game.whiteRank})
                    </span>
                  </span>
                </div>

                <span
                  data-testid="pro-game-result-badge"
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[10px] font-mono font-bold text-amber-300 shrink-0"
                >
                  <Trophy className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                  {game.result}
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                <div className="flex items-center gap-1.5 min-w-0 truncate">
                  <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                    {game.date}
                  </span>
                  <span className="text-zinc-600 shrink-0">·</span>
                  <span className="truncate text-zinc-300 font-medium">
                    {extractGameSubtitle(game.titleTh)}
                  </span>
                </div>
                {typeof game.moveCount === 'number' && (
                  <span
                    data-testid="pro-game-moves-badge"
                    className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-zinc-400 shrink-0"
                  >
                    {`${game.moveCount} ตา`}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
