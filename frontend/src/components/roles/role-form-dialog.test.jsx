import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import RoleFormDialog from './role-form-dialog';
import { permissionApi, roleApi } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  roleApi: { getRole: vi.fn().mockResolvedValue({ data: { name: 'Original role', code: 'original', description: 'Before', status: 'active', sort: 3 } }), updateRole: vi.fn().mockResolvedValue({}) },
  permissionApi: { getAllPermissions: vi.fn().mockResolvedValue({ data: { items: [] } }) },
  menuApi: { getMenuTree: vi.fn().mockResolvedValue({ data: { items: [] } }) },
}));
vi.mock('@/components/ui/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

it('loads edit defaults, validates cleared numeric fields, and submits edited values', async () => {
  const user = userEvent.setup();
  render(<RoleFormDialog open role={{ id: 'role-1' }} onOpenChange={vi.fn()} />);
  const name = await screen.findByDisplayValue('Original role');
  expect(screen.getByDisplayValue('Before')).toBeInTheDocument();
  await user.clear(name); await user.type(name, 'Changed role');
  const sort = screen.getByRole('spinbutton');
  await user.clear(sort);
  await user.click(screen.getByRole('button', { name: /保\s*存/ }));
  expect(roleApi.updateRole).not.toHaveBeenCalled();
  await user.type(sort, '8');
  await user.click(screen.getByRole('button', { name: /保\s*存/ }));
  await waitFor(() => expect(roleApi.updateRole).toHaveBeenCalledWith('role-1', expect.objectContaining({ name: 'Changed role', description: 'Before', code: 'original', sort: 8 })));
});

it('keeps the permission name and code inside the clickable Ant Design checkbox label', async () => {
  permissionApi.getAllPermissions.mockResolvedValueOnce({
    data: { items: [{ id: 'monitor-create', name: '创建监控', category: 'monitor', code: 'monitor:create' }] },
  });
  const user = userEvent.setup();
  render(<RoleFormDialog open role={{ id: 'role-1' }} onOpenChange={vi.fn()} />);
  await screen.findByDisplayValue('Original role');
  await user.click(screen.getByRole('tab', { name: '权限配置' }));

  const checkbox = await screen.findByRole('checkbox', { name: /创建监控.*monitor:create/ });
  const text = screen.getByText('(monitor:create)');
  expect(checkbox.closest('.ant-checkbox-wrapper')).toContainElement(text);
  expect(checkbox).not.toBeChecked();
  await user.click(text);
  expect(checkbox).toBeChecked();
});
