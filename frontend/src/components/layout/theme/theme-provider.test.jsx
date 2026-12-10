import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from './theme-provider';

function Probe() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return <><output>{theme}:{resolvedTheme}</output><button onClick={() => setTheme('dark')}>深色</button><button onClick={() => setTheme('system')}>系统</button></>;
}
beforeEach(() => localStorage.clear());
it('persists explicit preference and updates document color scheme', () => {
  render(<ThemeProvider><Probe /></ThemeProvider>);
  fireEvent.click(screen.getByText('深色'));
  expect(screen.getByText('dark:dark')).toBeInTheDocument();
  expect(document.documentElement).toHaveClass('dark');
  expect(document.documentElement.style.colorScheme).toBe('dark');
  expect(localStorage.getItem('theme')).toBe('dark');
});
it('treats saved system mode as light and only restores explicit dark', () => {
  localStorage.setItem('theme', 'system');
  const view = render(<ThemeProvider><Probe /></ThemeProvider>);
  expect(screen.getByText('light:light')).toBeInTheDocument();
  fireEvent(window, new StorageEvent('storage', { key: 'theme', newValue: 'dark' }));
  expect(screen.getByText('dark:dark')).toBeInTheDocument();
  fireEvent(window, new StorageEvent('storage', { key: 'theme', newValue: 'system' }));
  expect(screen.getByText('light:light')).toBeInTheDocument();
  view.unmount();
});
it('defaults to light even when the system is dark', () => {
  const original = window.matchMedia;
  window.matchMedia = () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  const view = render(<ThemeProvider><Probe /></ThemeProvider>);
  expect(screen.getByText('light:light')).toBeInTheDocument();
  expect(document.documentElement).not.toHaveClass('dark');
  view.unmount();
  window.matchMedia = original;
});
