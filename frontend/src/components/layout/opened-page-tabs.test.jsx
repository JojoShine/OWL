import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import OpenedPageTabs from './opened-page-tabs';

vi.mock('@/contexts/AppShellDataContext', () => ({ useAppShellData: () => ({ businessMenus: [], systemMenus: [
  { name: '角色管理', path: '/setting/roles' },
  { name: '系统设置', children: [{ name: '用户管理', path: '/setting/users', icon: 'Users' }] },
] }) }));

function Preview() {
  const location = useLocation();
  return <><OpenedPageTabs /><Link to="/setting/users">打开用户页</Link><output>{location.pathname}{location.search}</output></>;
}

it('tracks opened routes, preserves search parameters and closes pages individually', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter basename="/owl" initialEntries={['/owl/setting/roles?status=active']}><Preview /></MemoryRouter>);
  const strip = screen.getByRole('navigation', { name: '已打开页面' });
  const tab = (name) => within(strip).getByRole('tab', { name });
  const close = (name) => within(tab(name).parentElement).getByRole('button', { name: '关闭页签' });
  expect(within(tab('概览').parentElement).queryByRole('button')).not.toBeInTheDocument();
  expect(tab('概览').querySelector('.lucide-house')).toHaveAttribute('aria-hidden', 'true');
  expect(tab('角色管理').querySelector('.lucide-file-text')).toHaveAttribute('aria-hidden', 'true');
  expect(tab('角色管理')).toHaveAttribute('aria-selected', 'true');

  await user.click(screen.getByRole('link', { name: '打开用户页' }));
  expect(tab('用户管理').querySelector('.lucide-users')).toHaveAttribute('aria-hidden', 'true');
  expect(tab('用户管理')).toHaveAttribute('aria-selected', 'true');
  await user.click(tab('角色管理'));
  expect(screen.getByRole('status')).toHaveTextContent('/setting/roles?status=active');
  await user.click(close('用户管理'));
  expect(tab('角色管理')).toHaveAttribute('aria-selected', 'true');
  await user.click(close('角色管理'));
  expect(tab('概览')).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('status')).toHaveTextContent('/dashboard');
  expect(within(strip).getAllByRole('tab')).toHaveLength(1);
});
