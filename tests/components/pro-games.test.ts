import React from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProGameSelectorPanel } from '../../components/pro-games/ProGameSelectorPanel';
import { ProGamesWorkspace } from '../../components/pro-games/ProGamesWorkspace';
import { filterProGames, getProGamesCatalog } from '../../lib/pro-games/catalog';

describe('Pro Games UI & Workspace (PRO-UI-01, PRO-PAGE-01)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders ProGameSelectorPanel with category dropdown, game items, and result badges (PRO-UI-01, PRO-CAT-01)', () => {
    const catalog = getProGamesCatalog();
    const shusakuGames = filterProGames(catalog, 'shusaku');

    const html = renderToString(
      React.createElement(ProGameSelectorPanel, {
        games: shusakuGames,
        selectedGameId: shusakuGames[0].id,
        activeCategory: 'shusaku',
        onSelectCategory: () => {},
        onSelectGame: () => {},
      })
    );

    expect(html).toContain('data-testid="pro-game-selector"');
    expect(html).toContain('data-testid="pro-game-category-select"');
    expect(html).toContain('value="all"');
    expect(html).toContain('value="alphago"');
    expect(html).toContain('value="alphago-2017"');
    expect(html).toContain('value="shusaku"');
    expect(html).toContain('value="classic"');
    expect(html).toContain('value="modern"');
    expect(html).toContain(`data-testid="pro-game-item-${shusakuGames[0].id}"`);
    expect(html).toContain('data-testid="pro-game-result-badge"');
    expect(html).toContain('Honinbo Shusaku');
    expect(catalog.length).toBeGreaterThanOrEqual(50);
  });

  it('renders ProGamesWorkspace with board, replay controls, selector, timeline tree, and zero auto /api/analyze calls (PRO-PAGE-01)', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const html = renderToString(React.createElement(ProGamesWorkspace));

    // Board wrapper has explicit aspect-square sizing so absolute canvas never collapses to 0px
    expect(html).toContain('data-testid="go-board-wrapper"');
    expect(html).toContain('aspect-square');

    // Navigation & layout sections
    expect(html).toContain('data-testid="nav-link-play"');
    expect(html).toContain('data-testid="nav-link-pro-games"');
    expect(html).toContain('data-testid="pro-game-selector"');
    expect(html).toContain('data-testid="pro-move-comment-box"');
    expect(html).toContain('data-testid="btn-pro-analyze-katago"');
    expect(html).toContain('data-testid="timeline-tree-panel"');

    // Replay-only GoControls (no match action buttons)
    expect(html).toContain('data-testid="btn-replay-first"');
    expect(html).not.toContain('data-testid="btn-undo"');
    expect(html).not.toContain('data-testid="btn-pass"');
    expect(html).not.toContain('data-testid="btn-resign"');

    // Zero automatic /api/analyze requests on render/load
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('renders move-count badges and initializes Move #0 with full 0..N snapshots on mount (PRO-UI-02)', () => {
    const catalog = getProGamesCatalog();
    const htmlSelector = renderToString(
      React.createElement(ProGameSelectorPanel, {
        games: catalog,
        selectedGameId: catalog[0].id,
        activeCategory: 'all',
        onSelectCategory: () => {},
        onSelectGame: () => {},
      })
    );

    expect(htmlSelector).toContain('data-testid="pro-game-moves-badge"');
    expect(htmlSelector).toContain('325 ตา');
    expect(htmlSelector).toContain('280 ตา');

    const htmlWorkspace = renderToString(React.createElement(ProGamesWorkspace));
    expect(htmlWorkspace).toContain('Move #0');
    expect(htmlWorkspace).toContain(`กำลังแสดงตาที่ 0 จากทั้งหมด ${catalog[0].moveCount} ตา`);
  });
});
