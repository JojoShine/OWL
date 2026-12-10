import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { theme } from 'antd';
import { refreshStartupCache } from '@/lib/utils/startup-cache';
import { OwlAppearanceProvider } from './theme/appearance-provider';
import { ThemeProvider } from './theme/theme-provider';
import Header from './header';

globalThis.React = React;

vi.mock('@/lib/utils/auth', () => ({
  useAuth: () => ({ user: { username: 'alice' }, logout: vi.fn() }),
}));
vi.mock('@/components/notification/NotificationIcon', () => ({
  default: () => <span>通知</span>,
}));
vi.mock('@/contexts/AppShellDataContext', () => ({
  useAppShellData: () => ({ systemConfig: { enable_theme_switch: enableThemeSwitch } }),
}));
vi.mock('@/lib/utils/startup-cache', () => ({ refreshStartupCache: vi.fn().mockResolvedValue(true) }));

let enableThemeSwitch = false;

function PrimaryColor() {
  const { token } = theme.useToken();
  return <output aria-label="主色">{token.colorPrimary}</output>;
}

describe('Header', () => {
  it('labels the desktop toggle and forwards clicks', () => {
    const toggle = vi.fn();
    const view = render(<Header isDesktop navExpanded onMenuClick={toggle} />);
    const button = screen.getByRole('button', { name: '收起侧栏' });
    expect(button).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(button);
    expect(toggle).toHaveBeenCalledOnce();
    view.rerender(<Header isDesktop navExpanded={false} onMenuClick={toggle} />);
    expect(screen.getByRole('button', { name: '展开侧栏' })).toHaveAttribute('aria-expanded', 'false');
  });
  it('keeps the mobile navigation entry and respects a disabled theme switch', async () => {
    render(<Header onMenuClick={vi.fn()} />);

    expect(screen.getByRole('button', { name: '打开导航菜单' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /外观/ })).not.toBeInTheDocument();
  });

  it('reserves a disabled operation guide in the header', () => {
    render(<Header />);
    expect(screen.getByRole('button', { name: '操作指南' })).toBeDisabled();
  });

  it('refreshes startup data from the top-right control', async () => {
    render(<Header />);
    await userEvent.click(screen.getByRole('button', { name: '刷新缓存' }));
    expect(refreshStartupCache).toHaveBeenCalledOnce();
  });

  it('uses the fixed dark appearance and restores the selected light colors when switching back', async () => {
    enableThemeSwitch = true;
    localStorage.clear();
    const user = userEvent.setup();
    try {
      render(<ThemeProvider><OwlAppearanceProvider><Header /><PrimaryColor /></OwlAppearanceProvider></ThemeProvider>);
      const root = document.documentElement;

      await user.click(screen.getByRole('button', { name: /外观/ }));
      await user.click(screen.getByRole('menuitemradio', { name: '墨绿' }));
      expect(screen.getByLabelText('主色')).toHaveTextContent('#13644c');
      expect(root.style.getPropertyValue('--owl-scene-primary')).toBe('#13644c');

      await user.click(screen.getByRole('button', { name: /外观/ }));
      await user.click(screen.getByRole('menuitemradio', { name: '整个侧栏' }));
      expect(root).toHaveAttribute('data-sidebar-color-mode', 'full');

      await user.click(screen.getByRole('button', { name: /外观/ }));
      await user.click(screen.getByRole('menuitemradio', { name: '深色' }));
      expect(screen.getByLabelText('主色')).toHaveTextContent('#f4f4f5');
      expect(root).toHaveAttribute('data-scene', 'general');
      expect(root).toHaveAttribute('data-sidebar-color-mode', 'selected');
      expect(root).not.toHaveClass('theme-green');

      await user.click(screen.getByRole('button', { name: '外观：深色' }));
      expect(screen.queryByRole('menuitemradio', { name: '墨绿' })).not.toBeInTheDocument();
      expect(screen.queryByRole('menuitemradio', { name: '整个侧栏' })).not.toBeInTheDocument();
      await user.click(screen.getByRole('menuitemradio', { name: '浅色' }));
      expect(screen.getByLabelText('主色')).toHaveTextContent('#13644c');
      expect(root).toHaveAttribute('data-scene', 'forest');
      expect(root).toHaveAttribute('data-sidebar-color-mode', 'full');
    } finally {
      enableThemeSwitch = false;
      localStorage.clear();
    }
  });

  it('switches the sidebar background and remembers the choice when the app reloads', async () => {
    enableThemeSwitch = true;
    localStorage.clear();
    const user = userEvent.setup();
    const renderHeader = () => render(<ThemeProvider><OwlAppearanceProvider><Header /></OwlAppearanceProvider></ThemeProvider>);

    try {
      const { unmount } = renderHeader();
      const root = document.documentElement;
      expect(root).toHaveClass('light');
      expect(root).toHaveAttribute('data-scene', 'general');
      expect(root).toHaveAttribute('data-sidebar-color-mode', 'full');

      await user.click(screen.getByRole('button', { name: /外观/ }));
      await user.click(screen.getByRole('menuitemradio', { name: '仅选中项' }));
      expect(root).toHaveAttribute('data-sidebar-color-mode', 'selected');

      unmount();
      renderHeader();
      expect(root).toHaveAttribute('data-sidebar-color-mode', 'selected');

      await user.click(screen.getByRole('button', { name: /外观/ }));
      await user.click(screen.getByRole('menuitemradio', { name: '整个侧栏' }));
      expect(root).toHaveAttribute('data-sidebar-color-mode', 'full');
    } finally {
      enableThemeSwitch = false;
      localStorage.clear();
    }
  });
});
