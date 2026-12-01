import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AppHeader } from '../../components/go/AppHeader';

describe('AppHeader Flat & Streamlined Layout (UI-FLAT-HEADER-01)', () => {
  const defaultProps = {
    showCoordinates: true,
    zenMode: false,
    isSidebarOpen: true,
    isMobileSidebarOpen: false,
    isEngineMock: false,
    onOpenNewGame: () => {},
    onOpenHistory: () => {},
    onToggleCoordinates: () => {},
    onToggleZenMode: () => {},
    onToggleSidebar: () => {},
    onToggleMobileSidebar: () => {},
  };

  it('renders KataGo status under logo with green indicator and removes old slogan', () => {
    const html = renderToString(React.createElement(AppHeader, defaultProps));

    // Old slogan must be removed
    expect(html).not.toContain('ก้าวสู่ 1 ดั้ง ด้วยพลัง KataGo + AI Sensei');

    // KataGo status under logo exists
    expect(html).toContain('data-testid="logo-katago-status"');
    expect(html).toContain('KataGo Neural Net');
    expect(html).toContain('bg-emerald-400');
  });

  it('renders mock status correctly under logo when engine is mock', () => {
    const html = renderToString(
      React.createElement(AppHeader, {
        ...defaultProps,
        isEngineMock: true,
      })
    );

    expect(html).toContain('data-testid="logo-katago-status"');
    expect(html).toContain('Mock Engine');
    expect(html).toContain('bg-amber-400');
  });

  it('renders sidebar toggle as icon-only without Thai text labels', () => {
    const html = renderToString(React.createElement(AppHeader, defaultProps));

    expect(html).toContain('data-testid="btn-toggle-sidebar"');
    // Must NOT contain Thai text labels in button body
    expect(html).not.toContain('>ซ่อนแถบข้าง<');
    expect(html).not.toContain('>แสดงแถบข้าง<');
  });

  it('renders 3-dots menu button and New Game button on the right cluster', () => {
    const html = renderToString(React.createElement(AppHeader, defaultProps));

    expect(html).toContain('data-testid="btn-header-menu"');
    expect(html).toContain('data-testid="btn-new-game"');
  });

  it('applies flat aesthetic without heavy glowing shadows and gradients', () => {
    const html = renderToString(React.createElement(AppHeader, defaultProps));

    // No glowing amber shadows or gradient text in header
    expect(html).not.toContain('shadow-amber-500/20');
    expect(html).not.toContain('backdrop-blur-md');
    expect(html).not.toContain('bg-linear-to-r from-zinc-100 via-zinc-200 to-amber-400');
  });

  it('renders Play (/) and Pro Games (/pro-games) navigation links (PRO-NAV-01)', () => {
    const html = renderToString(
      React.createElement(AppHeader, {
        ...defaultProps,
        activeRoute: '/pro-games',
      })
    );

    expect(html).toContain('data-testid="nav-link-play"');
    expect(html).toContain('href="/"');
    expect(html).toContain('data-testid="nav-link-pro-games"');
    expect(html).toContain('href="/pro-games"');
  });
});
