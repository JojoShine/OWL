import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { roleApi } from '@/lib/api';
import RolesPage from './index';

vi.mock('@/lib/api', () => ({
  roleApi: {
    getRoles: vi.fn().mockResolvedValue({
      data: {
        items: [
          { id: 'active-role', name: '审计员', code: 'auditor', status: 'active' },
          { id: 'inactive-role', name: '访客', code: 'visitor', status: 'inactive' },
        ],
        pagination: { total: 2 },
      },
    }),
    getRole: vi.fn().mockResolvedValue({
      data: {
        name: '审计员', code: 'auditor', status: 'active',
        permissions: [{ id: 'log-read', name: '查看日志', code: 'log:read' }],
        menus: [{ id: 'logs', name: '日志管理', path: '/logs' }],
      },
    }),
    updateRole: vi.fn().mockResolvedValue({}),
  },
}));
vi.mock('@/lib/hooks/usePermission', () => ({
  usePermission: () => ({ canCreate: () => true, canUpdate: () => true, canDelete: () => true }),
}));
vi.mock('@/components/roles/role-form-dialog', () => ({ default: () => null }));
vi.mock('@/components/ui/toast', () => ({ toast: { success: vi.fn() } }));

it('shows an Ant Design status tag beside each role switch and updates it when toggled', async () => {
  render(<RolesPage />);
  const activeRole = within(await screen.findByRole('row', { name: /审计员/ }));
  const inactiveRole = within(await screen.findByRole('row', { name: /访客/ }));

  expect(activeRole.getByText('启用')).toHaveClass('ant-tag-outlined', 'ant-tag-success');
  expect(inactiveRole.getByText('禁用')).toHaveClass('ant-tag-outlined', 'ant-tag-default');

  await userEvent.click(activeRole.getByRole('switch', { name: '切换角色 审计员 状态' }));

  expect(activeRole.getByText('禁用')).toHaveClass('ant-tag-default');
  expect(roleApi.updateRole).toHaveBeenCalledExactlyOnceWith('active-role', { status: 'inactive' });
});

it('shows assigned permissions and menus in a read-only role dialog', async () => {
  render(<RolesPage />);
  await userEvent.click(await screen.findByRole('button', { name: '查看角色 审计员' }));

  const details = within((await screen.findByText('角色详情')).closest('[role="dialog"]'));
  await waitFor(() => expect(details.getByText('查看日志')).toBeVisible());
  expect(details.getByText('日志管理')).toBeInTheDocument();
  expect(details.queryByRole('checkbox')).not.toBeInTheDocument();
  expect(details.queryByRole('button', { name: '保存' })).not.toBeInTheDocument();
});
