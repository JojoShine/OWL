import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppearanceProvider } from '@/contexts/AppearanceContext';
import { ColorThemeToggle } from './color-theme-toggle';
import { ThemeProvider } from './theme-provider';

beforeEach(() => localStorage.clear());

function renderMenu() {
  return render(<ThemeProvider><AppearanceProvider><ColorThemeToggle /></AppearanceProvider></ThemeProvider>);
}

describe('appearance menu', () => {
  it('preserves a selected palette and can restore the project default', async () => {
    const user = userEvent.setup();
    const { unmount } = renderMenu();
    await user.click(screen.getByRole('button', { name: /外观/ }));
    await user.click(screen.getByRole('menuitemradio', { name: '紫色' }));
    expect(screen.getByRole('button', { name: '外观：浅色，紫色' })).toBeInTheDocument();
    unmount();
    renderMenu();
    await user.click(screen.getByRole('button', { name: '外观：浅色，紫色' }));
    await user.click(screen.getByRole('menuitem', { name: '恢复项目默认' }));
    expect(screen.getByRole('button', { name: '外观：浅色，通用' })).toBeInTheDocument();
  });
  it('can be opened and closed by keyboard, returning focus to the trigger', async () => {
    const user = userEvent.setup();
    renderMenu();
    const trigger = screen.getByRole('button', { name: /外观/ });
    trigger.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('menuitemradio', { name: '政务蓝' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
