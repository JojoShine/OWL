import React from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import UsersPage from './index';
import { userApi } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  userApi: {
    getUsers: vi.fn(),
    getUser: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn(),
  },
}));
vi.mock('@/lib/utils', () => ({
  cn: (...inputs) => inputs.filter(Boolean).join(' '),
}));
vi.mock('@/components/ui/date-picker', () => ({ DatePicker: () => null }));
vi.mock('@/components/ui/combobox', () => ({ Combobox: () => null }));
vi.mock('@/lib/hooks/usePermission', () => ({
  usePermission: () => ({
    canCreate: () => true,
    canUpdate: () => true,
    canDelete: () => true,
  }),
}));
vi.mock('@/components/users/user-form-dialog', () => ({ default: () => null }));
vi.mock('@/components/sensitive-fields/plain-access-button', () => ({
  default: ({ recordId }) => <span data-testid="plain-access-record">{recordId.substring(0, 8)}</span>,
}));

const deferred = () => {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
};

describe('UsersPage queries', () => {
  beforeEach(() => {
    userApi.getUsers.mockResolvedValue({
      data: { items: [], pagination: { total: 0 } },
    });
  });

  it('opens masked user details without editing controls', async () => {
    userApi.getUsers.mockResolvedValueOnce({ data: { items: [{ id: 'alice', username: 'alice' }], pagination: { total: 1 } } });
    userApi.getUser.mockResolvedValueOnce({
      data: { username: 'alice', email: 'a***@example.com', roles: [{ id: 'auditor', name: '审计员' }], password: 'unexpected-value' },
    });
    render(<UsersPage />);

    await userEvent.click(await screen.findByRole('button', { name: '查看用户 alice' }));
    const details = within((await screen.findByText('用户详情')).closest('[role="dialog"]'));
    await waitFor(() => expect(details.getByText('a***@example.com')).toBeVisible());
    expect(details.getByText('审计员')).toBeInTheDocument();
    expect(details.queryByText('unexpected-value')).not.toBeInTheDocument();
    expect(details.queryByRole('textbox')).not.toBeInTheDocument();
    expect(details.queryByRole('button', { name: '保存' })).not.toBeInTheDocument();
  });

  it('keeps search with the table and supports Enter and reset', async () => {
    const user = userEvent.setup();
    render(<UsersPage />);
    await waitFor(() => expect(userApi.getUsers).toHaveBeenCalled());
    const search = screen.getByRole('search');
    expect(search).toHaveClass('ant-pro-query-filter');
    const workspace = search.closest('[data-slot="page-workspace"]');
    expect(workspace).not.toBeNull();
    expect(workspace.querySelector('[data-slot="page-toolbar"]')).toContainElement(search);
    expect(workspace.querySelector('[data-slot="page-surface"]')).toContainElement(screen.getByRole('table'));
    const input = screen.getByRole('textbox', { name: '搜索用户名、邮箱...' });
    await user.type(input, 'alice{Enter}');
    await waitFor(() => expect(userApi.getUsers).toHaveBeenLastCalledWith({
      search: 'alice',
      page: 1,
      limit: 10,
    }, { errorMode: 'inline' }));
    await user.click(screen.getByRole('button', { name: '重置' }));
    await waitFor(() => expect(userApi.getUsers).toHaveBeenLastCalledWith({
      search: '',
      page: 1,
      limit: 10,
    }, { errorMode: 'inline' }));
    expect(screen.getByRole('textbox', { name: '搜索用户名、邮箱...' })).toHaveValue('');
  });

  it('combines a status filter with the keyword and requests server-side sorting', async () => {
    const user = userEvent.setup();
    render(<UsersPage />);
    const input = screen.getByRole('textbox', { name: '搜索用户名、邮箱...' });
    await user.type(input, 'alice');
    await user.click(await screen.findByRole('combobox', { name: '选择状态' }));
    await user.click(await screen.findByText('禁用'));
    await user.click(screen.getByRole('button', { name: '查询' }));
    await waitFor(() => expect(userApi.getUsers).toHaveBeenLastCalledWith({
      search: 'alice', status: 'inactive', page: 1, limit: 10,
    }, { errorMode: 'inline' }));

    await user.click(screen.getByRole('columnheader', { name: '用户' }));
    await waitFor(() => expect(userApi.getUsers).toHaveBeenLastCalledWith({
      search: 'alice', status: 'inactive', sort: 'username', order: 'ASC', page: 1, limit: 10,
    }, { errorMode: 'inline' }));
  });

  it('remembers columns hidden through the ProTable toolbar', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<UsersPage />);
    try {
      await user.click(screen.getByRole('img', { name: 'setting' }));
      await user.click(await screen.findByRole('checkbox', { name: /手机号/ }));
      expect(screen.queryByRole('columnheader', { name: '手机号' })).not.toBeInTheDocument();
      unmount();
      render(<UsersPage />);
      expect(screen.queryByRole('columnheader', { name: '手机号' })).not.toBeInTheDocument();
    } finally {
      localStorage.removeItem('owl-users-pro-columns');
    }
  });

  it('keeps the status action visible and adds a semantic label', async () => {
    userApi.getUsers.mockResolvedValueOnce({
      data: {
        items: [{ id: 1, username: 'alice', status: 'active' }],
        pagination: { total: 1 },
      },
    });
    render(<UsersPage />);
    expect((await screen.findAllByText('正常')).length).toBeGreaterThan(0);
    expect(screen.getByText('正常', { selector: '.ant-tag' })).toHaveClass('ant-tag-outlined', 'ant-tag-success');
    expect((await screen.findAllByRole('switch', { name: '切换用户 alice 状态' })).length).toBeGreaterThan(0);
    const table = screen.getByRole('table');
    expect(table.closest('.ant-pro-card')).toBeNull();
    expect(table.closest('.ant-table-wrapper')).not.toHaveClass('owl-user-table');
    expect(table.closest('.ant-table')).not.toHaveClass('ant-table-small');
  });

  it('normalizes numeric record IDs before rendering masked-field actions', async () => {
    userApi.getUsers.mockResolvedValueOnce({
      data: {
        items: [{ id: 1, username: 'alice', email: 'ali***@example.com', status: 'active' }],
        pagination: { total: 1 },
      },
    });

    render(<UsersPage />);

    const recordActions = await screen.findAllByTestId('plain-access-record');
    expect(recordActions.length).toBeGreaterThan(0);
    recordActions.forEach((action) => expect(action).toHaveTextContent('1'));
  });

  it('runs an identical query again and ignores an older slow response', async () => {
    const interaction = userEvent.setup();
    const slow = deferred();
    const fast = deferred();
    userApi.getUsers
      .mockResolvedValueOnce({ data: { items: [], pagination: { total: 0 } } })
      .mockImplementationOnce(() => slow.promise)
      .mockImplementationOnce(() => fast.promise);

    render(<UsersPage />);
    await waitFor(() => expect(userApi.getUsers).toHaveBeenCalledTimes(1));
    const input = screen.getByPlaceholderText('搜索用户名、邮箱...');
    await interaction.type(input, 'alice');
    await interaction.click(screen.getByRole('button', { name: '查询' }));
    await waitFor(() => expect(userApi.getUsers).toHaveBeenCalledTimes(2));
    await interaction.clear(input);
    await interaction.type(input, 'bob');
    await interaction.click(screen.getByRole('button', { name: '查询' }));
    await waitFor(() => expect(userApi.getUsers).toHaveBeenCalledTimes(3));

    await act(async () => fast.resolve({
      data: {
        items: [{ id: 2, username: 'bob', status: 'active' }],
        pagination: { total: 1 },
      },
    }));
    expect((await screen.findAllByText('bob')).length).toBeGreaterThan(0);
    await act(async () => slow.resolve({
      data: {
        items: [{ id: 1, username: 'alice', status: 'active' }],
        pagination: { total: 1 },
      },
    }));
    expect(screen.getAllByText('bob').length).toBeGreaterThan(0);
    expect(screen.queryByText('alice')).not.toBeInTheDocument();

    await interaction.click(screen.getByRole('button', { name: '查询' }));
    await waitFor(() => expect(userApi.getUsers).toHaveBeenCalledTimes(4));
  });
  it('distinguishes a failed request from an empty result and supports retry', async () => {
    userApi.getUsers.mockRejectedValueOnce(new Error('连接中断'));
    const interaction = userEvent.setup();
    render(<UsersPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('用户列表加载失败，请重试');
    await interaction.click(screen.getByRole('button', { name: '重试' }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('returns to a valid page after deleting the only record on the last page', async () => {
    const interaction = userEvent.setup();
    userApi.deleteUser.mockResolvedValueOnce({});
    userApi.getUsers
      .mockResolvedValueOnce({ data: { items: [{ id: 1, username: 'first', status: 'active' }], pagination: { total: 11 } } })
      .mockResolvedValueOnce({ data: { items: [{ id: 11, username: 'last', status: 'active' }], pagination: { total: 11 } } })
      .mockResolvedValueOnce({ data: { items: [], pagination: { total: 10 } } })
      .mockResolvedValueOnce({ data: { items: [{ id: 1, username: 'first', status: 'active' }], pagination: { total: 10 } } });
    render(<UsersPage />);
    await screen.findAllByText('first');
    await interaction.click(screen.getByRole('button', { name: '下一页' }));
    await screen.findAllByText('last');
    const action = screen.getByRole('button', { name: '删除用户 last' });
    expect(action).toHaveClass('ant-btn-link', 'ant-btn-dangerous');
    expect(action).toHaveTextContent('删除');
    await interaction.click(action);
    await interaction.click(screen.getByRole('button', { name: '删除', exact: true }));
    await waitFor(() => expect(userApi.getUsers).toHaveBeenLastCalledWith({ search: '', page: 1, limit: 10 }, { errorMode: 'inline' }));
    expect((await screen.findAllByText('first')).length).toBeGreaterThan(0);
  });

  it('keeps the delete confirmation open when deletion fails and cancel sends no write', async () => {
    const interaction = userEvent.setup();
    userApi.getUsers.mockResolvedValue({ data: { items: [{ id: 1, username: 'alice', status: 'active' }], pagination: { total: 1 } } });
    userApi.deleteUser.mockRejectedValueOnce(new Error('删除暂时不可用'));
    render(<UsersPage />);
    await screen.findAllByText('alice');
    await interaction.click(screen.getAllByRole('button', { name: '删除用户 alice' })[0]);
    await interaction.click(screen.getByRole('button', { name: '取消', exact: true }));
    expect(userApi.deleteUser).not.toHaveBeenCalled();
    await interaction.click(screen.getAllByRole('button', { name: '删除用户 alice' })[0]);
    await interaction.click(screen.getByRole('button', { name: '删除', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent('删除失败，请重试');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

});
