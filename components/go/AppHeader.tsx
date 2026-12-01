'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Eye,
  EyeOff,
  Grid,
  History,
  Layers,
  MoreVertical,
  PanelRightClose,
  PanelRightOpen,
  PlusCircle,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EngineStatusBadge } from './EngineStatusBadge';

interface AppHeaderProps {
  activeRoute?: '/' | '/pro-games';
  showCoordinates: boolean;
  soundEnabled?: boolean;
  zenMode?: boolean;
  isSidebarOpen?: boolean;
  isMobileSidebarOpen?: boolean;
  isEngineMock: boolean;
  onOpenNewGame?: () => void;
  onOpenHistory?: () => void;
  onToggleCoordinates: () => void;
  onToggleSound?: () => void;
  onToggleZenMode?: () => void;
  onToggleSidebar?: () => void;
  onToggleMobileSidebar?: () => void;
}

export function AppHeader({
  activeRoute = '/',
  showCoordinates,
  soundEnabled = true,
  zenMode = false,
  isSidebarOpen = true,
  isMobileSidebarOpen = false,
  isEngineMock,
  onOpenNewGame,
  onOpenHistory,
  onToggleCoordinates,
  onToggleSound,
  onToggleZenMode,
  onToggleSidebar,
  onToggleMobileSidebar,
}: AppHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    }

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  return (
    <header className="border-b border-zinc-800 bg-zinc-900 sticky top-0 z-30 px-3 sm:px-4 lg:px-6 py-2.5 flex flex-wrap sm:flex-nowrap shrink-0 items-center justify-between gap-2 sm:gap-4">
      {/* Left: Branding & KataGo Status */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-zinc-950 font-bold shrink-0">
          <Layers className="w-4 h-4 text-zinc-950 stroke-[2.5]" />
        </div>
        <div className="flex flex-col gap-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold text-zinc-100 tracking-tight leading-none">
              GoMaster
            </h1>
            <span
              data-testid="logo-target-badge"
              className="hidden sm:inline-flex text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-zinc-800 text-amber-400 border border-zinc-700"
            >
              1 Dan Target
            </span>
          </div>
          <EngineStatusBadge isMock={isEngineMock} variant="under-logo" />
        </div>
      </div>

      {/* Center Navigation: Play vs Pro Games */}
      <nav
        aria-label="โหมดหลัก"
        className="flex items-center gap-1 p-0.5 rounded-lg bg-zinc-950 border border-zinc-800 shrink-0 order-3 sm:order-2 w-full sm:w-auto justify-center"
      >
        <Link
          href="/"
          data-testid="nav-link-play"
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
            activeRoute === '/'
              ? 'bg-zinc-800 text-amber-400 border border-zinc-700'
              : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
          }`}
        >
          <Swords className="w-3.5 h-3.5 shrink-0" />
          <span>เล่นกับ AI</span>
        </Link>
        <Link
          href="/pro-games"
          data-testid="nav-link-pro-games"
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
            activeRoute === '/pro-games'
              ? 'bg-zinc-800 text-amber-400 border border-zinc-700'
              : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span>คลังเกมโปร</span>
        </Link>
      </nav>

      {/* Right Controls: [เริ่มเกมใหม่] [จุด 3 จุด] [ซ่อนแถบข้าง] */}
      <div className="flex items-center gap-1.5 sm:gap-2 text-sm ml-auto order-2 sm:order-3">
        {/* เริ่มเกมใหม่ */}
        {onOpenNewGame && (
          <button
            onClick={onOpenNewGame}
            data-testid="btn-new-game"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs transition-colors active:scale-95 shrink-0"
            title="เริ่มเกมใหม่และปรับตั้งค่า"
          >
            <PlusCircle className="w-3.5 h-3.5 fill-current text-zinc-950" />
            <span>เริ่มเกมใหม่</span>
          </button>
        )}

        {/* เมนูจุด 3 จุด (โหมดปกติ/พิกัด/ประวัติแข่ง) */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            data-testid="btn-header-menu"
            aria-expanded={isMenuOpen}
            aria-label="เมนูเพิ่มเติม"
            className={`p-1.5 rounded-lg border text-xs transition-colors active:scale-95 ${
              isMenuOpen
                ? 'bg-zinc-700 border-zinc-600 text-zinc-100'
                : 'bg-zinc-800 border-zinc-700/70 hover:bg-zinc-750 text-zinc-300'
            }`}
            title="เมนูเพิ่มเติม"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {isMenuOpen && (
            <div
              data-testid="header-menu-dropdown"
              className="absolute right-0 mt-1.5 w-56 rounded-xl border border-zinc-800 bg-zinc-900 py-1.5 shadow-lg z-50 text-xs text-zinc-200 animate-in fade-in zoom-in-95 duration-100"
            >
              {/* ประวัติการแข่ง & SGF */}
              {onOpenHistory && (
                <button
                  type="button"
                  data-testid="menu-item-history"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onOpenHistory();
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left hover:bg-zinc-800 transition-colors text-amber-400"
                >
                  <History className="w-4 h-4 shrink-0 text-amber-400" />
                  <span className="font-medium text-zinc-200">ประวัติแข่ง & SGF</span>
                </button>
              )}

              {/* พิกัดกระดาน */}
              <button
                type="button"
                data-testid="menu-item-coordinates"
                onClick={() => {
                  onToggleCoordinates();
                }}
                className="w-full flex items-center justify-between px-3.5 py-2 text-left hover:bg-zinc-800 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Grid className="w-4 h-4 shrink-0 text-zinc-400" />
                  <span className="font-medium">พิกัดกระดาน</span>
                </div>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded font-mono ${
                    showCoordinates
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-zinc-800 text-zinc-500'
                  }`}
                >
                  {showCoordinates ? 'เปิด' : 'ปิด'}
                </span>
              </button>

              {/* เสียงวางหมาก */}
              {onToggleSound && (
                <button
                  type="button"
                  data-testid="menu-item-sound"
                  onClick={() => {
                    onToggleSound();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2 text-left hover:bg-zinc-800 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 shrink-0 text-zinc-400" />
                    ) : (
                      <VolumeX className="w-4 h-4 shrink-0 text-zinc-500" />
                    )}
                    <span className="font-medium">เสียงวางหมาก</span>
                  </div>
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded font-mono ${
                      soundEnabled
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-zinc-800 text-zinc-500'
                    }`}
                  >
                    {soundEnabled ? 'เปิด' : 'ปิด'}
                  </span>
                </button>
              )}

              {/* โหมดปกติ / โหมดเล่นเอง */}
              {onToggleZenMode && (
                <button
                  type="button"
                  data-testid="menu-item-zen"
                  onClick={() => {
                    onToggleZenMode();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2 text-left hover:bg-zinc-800 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    {zenMode ? (
                      <EyeOff className="w-4 h-4 shrink-0 text-purple-400" />
                    ) : (
                      <Eye className="w-4 h-4 shrink-0 text-zinc-400" />
                    )}
                    <span className="font-medium">
                      {zenMode ? 'โหมดเล่นเอง (Zen)' : 'โหมดปกติ'}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded ${
                      zenMode
                        ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {zenMode ? 'เปิด' : 'ปิด'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* ปุ่มซ่อนแถบข้าง (Icon-only ชิดขวา) */}
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            data-testid="btn-toggle-sidebar"
            className={`hidden lg:flex items-center justify-center p-1.5 rounded-lg border transition-colors active:scale-95 ${
              isSidebarOpen
                ? 'bg-zinc-800 border-zinc-700/70 hover:bg-zinc-700 text-zinc-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
            }`}
            title={isSidebarOpen ? 'ซ่อนแถบข้าง' : 'แสดงแถบข้าง'}
            aria-label={isSidebarOpen ? 'ซ่อนแถบข้าง' : 'แสดงแถบข้าง'}
          >
            {isSidebarOpen ? (
              <PanelRightClose className="w-4 h-4" />
            ) : (
              <PanelRightOpen className="w-4 h-4" />
            )}
          </button>
        )}

        {/* ปุ่มวิเคราะห์สำหรับมือถือ */}
        {onToggleMobileSidebar && (
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            aria-expanded={isMobileSidebarOpen}
            aria-controls="game-analysis"
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs text-zinc-300 lg:hidden"
          >
            {isMobileSidebarOpen ? 'กลับกระดาน' : 'วิเคราะห์'}
          </button>
        )}
      </div>
    </header>
  );
}
