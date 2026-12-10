import { ConfigProvider, Table } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicTable } from '@/components/dynamic-module/DynamicTable';
import LogTable from '@/components/logs/LogTable';
import NotificationList from '@/components/notification/NotificationList';
import { useNativeTable } from './native-table';

const column = { key: 'name', label: '名称' };
const rows = [{ id: 0, name: '管理员', code: 'admin' }];

function TestTable(props) {
  const tableProps = useNativeTable(props);
  return <ConfigProvider locale={zhCN}><Table {...tableProps} /></ConfigProvider>;
}

afterEach(() => localStorage.clear());

it('refreshes notifications and exposes the fullscreen control', async () => {
  const onRefresh = vi.fn();
  render(<NotificationList onRefresh={onRefresh} />);

  await userEvent.click(screen.getByRole('img', { name: 'reload' }));
  expect(onRefresh).toHaveBeenCalledExactlyOnceWith();
  expect(screen.getByRole('img', { name: 'fullscreen' })).toBeInTheDocument();
});

it('changes the ProTable density from its default', async () => {
  const user = userEvent.setup();
  render(<ConfigProvider locale={zhCN}><NotificationList /></ConfigProvider>);
  const table = screen.getByRole('table').closest('.ant-table');
  expect(table).toHaveClass('ant-table-medium');

  await user.click(screen.getByRole('img', { name: 'column-height' }));
  await user.click(await screen.findByRole('menuitem', { name: '紧凑' }));
  expect(table).toHaveClass('ant-table-small');
});

it('lets notifications hide the operation column while keeping saved column preferences', async () => {
  const user = userEvent.setup();
  const key = `owl-pro-columns:${window.location.pathname}:type,title,content,created_at`;
  localStorage.setItem(key, JSON.stringify({ title: { show: false }, __actions: { show: true, disable: true } }));

  const { unmount } = render(<ConfigProvider locale={zhCN}><NotificationList /></ConfigProvider>);
  expect(screen.queryByRole('columnheader', { name: '标题' })).not.toBeInTheDocument();
  expect(screen.getByRole('columnheader', { name: '操作' })).toBeInTheDocument();

  await user.click(screen.getByRole('img', { name: 'setting' }));
  const operation = await screen.findByRole('checkbox', { name: /操作/ });
  expect(operation).toBeEnabled();
  await user.click(operation);
  expect(screen.queryByRole('columnheader', { name: '操作' })).not.toBeInTheDocument();
  unmount();

  render(<ConfigProvider locale={zhCN}><NotificationList /></ConfigProvider>);
  expect(screen.queryByRole('columnheader', { name: '标题' })).not.toBeInTheDocument();
  expect(screen.queryByRole('columnheader', { name: '操作' })).not.toBeInTheDocument();
});

it('shows a native text action for viewing log details', async () => {
  render(<LogTable type="operation" logs={[{ id: 'log-1', type: 'operation', url: '/example' }]} />);

  const action = screen.getByRole('button', { name: '查看日志详情' });
  expect(action.closest('.ant-table')).toHaveClass('ant-table-medium');
  expect(action).toHaveClass('ant-btn-link');
  expect(action).toHaveTextContent('查看详情');
  await userEvent.click(action);
  await waitFor(() => expect(screen.getByRole('dialog', { name: '日志详情' })).toBeVisible());
});

it('shows every column without a custom settings row', () => {
  const props = { columns: [column, { key: 'code', label: '角色代码' }], data: rows };
  const { container } = render(<TestTable {...props} />);
  expect(container.querySelector('.ant-table-title')).toBeNull();
  expect(screen.getByRole('columnheader', { name: '名称' })).toBeInTheDocument();
  expect(screen.getByRole('columnheader', { name: '角色代码' })).toBeInTheDocument();
});

it('renders the configured cell and action with the original record and zero row key', async () => {
  const action = vi.fn();
  const name = { ...column, headerClassName: 'name-heading', cellClassName: 'name-cell', numeric: true,
    render: (value, record) => `${value}:${record.code}` };
  render(<TestTable columns={[name]} data={rows} actions={(record) => <button onClick={() => action(record)}>查看</button>} />);
  const table = screen.getByRole('table');
  const cell = within(table).getByRole('cell', { name: '管理员:admin' });
  expect(cell).toHaveClass('name-cell', 'tabular-data');
  expect(cell.closest('tr')).toHaveAttribute('data-row-key', '0');
  expect(within(table).getByRole('columnheader', { name: '名称' })).toHaveClass('name-heading');
  await userEvent.click(within(table).getByRole('button', { name: '查看' }));
  expect(action).toHaveBeenCalledWith(rows[0]);
});

it('keeps the settled rows visible while the next request is loading', async () => {
  const { rerender } = render(<TestTable columns={[column]} data={rows} />);
  rerender(<TestTable columns={[column]} data={[]} loading />);
  expect(screen.getByRole('cell', { name: '管理员' }).closest('tr')).toHaveAttribute('inert');
  await waitFor(() => expect(document.querySelector('.ant-spin[aria-busy="true"]')).toBeInTheDocument());
  rerender(<TestTable columns={[column]} data={[{ id: 1, name: '访客' }]} />);
  expect(screen.getByRole('cell', { name: '访客' })).toBeInTheDocument();
  expect(screen.queryByRole('cell', { name: '管理员' })).not.toBeInTheDocument();
});

it('keeps the total visible for empty and single-page tables', () => {
  const props = { columns: [column], onPageChange: vi.fn() };
  const { rerender } = render(<TestTable {...props} data={[]} pagination={{ page: 1, total: 0, pageSize: 10 }} />);
  expect(screen.getByText('暂无数据', { selector: '.ant-empty-description' })).toBeInTheDocument();
  expect(screen.getByText('共 0 条记录')).toBeInTheDocument();
  rerender(<TestTable {...props} data={rows} pagination={{ page: 1, total: 1, pageSize: 10 }} />);
  expect(screen.getByText('共 1 条记录')).toBeInTheDocument();
});

it('loads the selected server page and resets to the first page when page size changes', async () => {
  const user = userEvent.setup();
  const calls = [];
  render(
    <TestTable
      columns={[column]}
      data={rows}
      pagination={{ page: 2, total: 80, pageSize: 10 }}
      onPageChange={(page) => calls.push(`page:${page}`)}
      onPageSizeChange={(size) => calls.push(`size:${size}`)}
    />,
  );

  await user.click(screen.getByTitle('3'));
  expect(calls).toEqual(['page:3']);
  await user.click(screen.getByRole('combobox'));
  await user.click(screen.getByRole('option', { name: /20/ }));
  expect(calls).toEqual(['page:3', 'size:20', 'page:1']);
});

it('scopes dynamic bulk selection to the displayed page', async () => {
  const onSelectRows = vi.fn();
  render(
    <DynamicTable
      data={[{ id: 'current', name: '本页记录' }]}
      fields={[{ name: 'name', label: '名称', showInList: true }]}
      features={{ batchDelete: true }}
      selectedRows={['previous']}
      onSelectRows={onSelectRows}
    />
  );

  await userEvent.click(screen.getByRole('checkbox', { name: '全选' }));
  expect(onSelectRows).toHaveBeenCalledExactlyOnceWith(['current']);
});

it('renders saved enum formats as native tags', () => {
  render(
    <DynamicTable
      data={[{ id: 'record', state: 'ready', result: 'bad' }]}
      fields={[
        { name: 'state', label: '状态', showInList: true, codeMapping: {
          type: 'enum', mappings: { ready: { label: '就绪', variant: 'success' } },
        } },
        { name: 'result', label: '结果', showInList: true, formatType: 'enum', formatOptions: {
          enumMap: { bad: { label: '异常', variant: 'destructive' } },
        } },
      ]}
    />,
  );

  expect(screen.getByText('就绪')).toHaveClass('ant-tag-outlined', 'ant-tag-success');
  expect(screen.getByText('异常')).toHaveClass('ant-tag-outlined', 'ant-tag-error');
});
