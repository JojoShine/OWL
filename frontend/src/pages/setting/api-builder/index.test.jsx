import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { apiBuilderApi } from '@/lib/api';
import ApiBuilderPage from './index';

vi.mock('@/lib/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/lib/api', () => ({ apiBuilderApi: { getInterfaces: vi.fn() } }));
vi.mock('@/components/api-builder/api-keys-dialog', () => ({ default: () => null }));
vi.mock('@/components/api-builder/test-interface-dialog', () => ({ default: () => null }));

afterEach(() => localStorage.clear());

it('pins the operation column on the right and keeps it configurable with legacy settings', async () => {
  const user = userEvent.setup();
  const storageKey = `owl-pro-columns:${window.location.pathname}:name,endpoint,version,method,status,createdAt`;
  localStorage.setItem(storageKey, JSON.stringify({
    endpoint: { show: false },
    __actions: { show: true, disable: true },
    'interface-actions': { show: true },
  }));
  apiBuilderApi.getInterfaces.mockResolvedValue({ data: { items: [], pagination: { total: 0 } } });
  const { unmount } = render(<ApiBuilderPage />);

  await screen.findByText('暂无数据', { selector: '.ant-empty-description' });
  expect(screen.queryByRole('columnheader', { name: '端点' })).not.toBeInTheDocument();
  expect(screen.getByRole('columnheader', { name: '操作' })).toHaveClass('ant-table-cell-fix-end');
  await user.click(screen.getByRole('img', { name: 'setting' }));
  const operation = await screen.findByRole('checkbox', { name: /操作/ });
  expect(operation).toBeEnabled();
  await user.click(operation);
  expect(screen.queryByRole('columnheader', { name: '操作' })).not.toBeInTheDocument();
  unmount();

  apiBuilderApi.getInterfaces.mockResolvedValue({ data: { items: [{
    id: 'orders', name: '订单查询', endpoint: '/orders', version: 1, method: 'GET', status: 'active',
  }], pagination: { total: 1 } } });
  render(<ApiBuilderPage />);
  await screen.findByRole('cell', { name: '订单查询' });
  expect(screen.queryByRole('button', { name: '调用说明' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('img', { name: 'setting' }));
  await user.click(await screen.findByRole('checkbox', { name: /操作/ }));
  const instructions = screen.getByRole('button', { name: '调用说明' });
  expect(instructions).toBeEnabled();
  expect(instructions.closest('td')).toHaveClass('ant-table-cell-fix-end');
});
