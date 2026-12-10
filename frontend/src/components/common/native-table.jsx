import { cloneElement, useEffect, useRef } from 'react';
import { Empty, Space, Typography } from 'antd';
import './native-table.css';

const EMPTY_ROWS = [];
const PAGE_SIZES = [5, 10, 15, 20, 50, 100];

export const pageListTableProps = {
  className: 'owl-list-table owl-page-list-table',
  cardProps: false,
  defaultSize: 'middle',
};

export function proTableOptions(onRefresh) {
  return { reload: onRefresh ? () => onRefresh() : false, fullScreen: true };
}

export function tablePagination(pagination, onPageChange, onPageSizeChange, pageSizeOptions = PAGE_SIZES) {
  if (!pagination || !onPageChange || !pagination.total) return false;
  const { page, pageSize, total } = pagination;

  return {
    current: page,
    pageSize,
    total,
    showTotal: (count) => `共 ${count} 条记录`,
    showSizeChanger: { 'aria-label': '每页条数', disabled: !onPageSizeChange, showSearch: false },
    pageSizeOptions,
    showLessItems: true,
    className: total <= pageSize ? 'owl-single-page' : undefined,
    itemRender: (_, type, element) => type === 'prev' || type === 'next'
      ? cloneElement(element, { 'aria-label': type === 'prev' ? '上一页' : '下一页' })
      : element,
    onChange: (nextPage, nextSize) => {
      if (nextSize !== pageSize && onPageSizeChange) {
        onPageSizeChange(nextSize);
        onPageChange(1);
      } else {
        onPageChange(nextPage);
      }
    },
  };
}

function listColumns(columns, actions, actionsLabel, actionColumn) {
  const tableColumns = columns.map(({ key, label, width, headerClassName, cellClassName, numeric, render, ...column }) => ({
    key,
    dataIndex: key,
    title: label,
    width,
    onHeaderCell: () => ({ className: headerClassName }),
    onCell: () => ({ className: [numeric && 'tabular-data', cellClassName].filter(Boolean).join(' ') }),
    render: (_, row) => render ? render(row[key], row) : row[key] ?? '-',
    ...column,
  }));

  if (actions) {
    tableColumns.push({
      key: '__actions',
      title: actionsLabel,
      align: 'right',
      valueType: 'option',
      disable: true,
      ...actionColumn,
      render: (_, row) => <Space size={4}>{actions(row)}</Space>,
    });
  }

  return tableColumns;
}

function useTableProps({
  columns, data = EMPTY_ROWS, loading = false, actions, actionsLabel = '操作', actionColumn,
  pagination, onPageChange, onPageSizeChange, pageSizeOptions, rowKey = 'id', emptyText = '暂无数据',
}) {
  const settledRows = useRef(data);
  useEffect(() => {
    if (!loading) settledRows.current = data;
  }, [data, loading]);
  const rows = loading ? settledRows.current : data;

  return {
    columns: listColumns(columns, actions, actionsLabel, actionColumn),
    className: 'owl-list-table',
    dataSource: rows,
    rowKey: typeof rowKey === 'function' ? rowKey : (row) => row[rowKey] ?? rows.indexOf(row),
    onRow: () => ({ inert: loading || undefined }),
    loading,
    scroll: { x: 'max-content' },
    locale: { emptyText: loading ? null : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} /> },
    pagination: tablePagination(pagination, onPageChange, onPageSizeChange, pageSizeOptions),
    footer: pagination?.total === 0 ? () => <Typography.Text type="secondary">共 0 条记录</Typography.Text> : undefined,
  };
}

export function useNativeTable(props) {
  return { ...useTableProps(props), size: 'small' };
}

export function useProTableProps({ tableKey, onRefresh, defaultSize = pageListTableProps.defaultSize, ...props }) {
  const tableProps = useTableProps(props);
  const key = tableKey ?? props.columns.map(({ key: columnKey }) => columnKey).join(',');

  return {
    ...tableProps,
    ...pageListTableProps,
    defaultSize,
    search: false,
    options: proTableOptions(onRefresh),
    columnsState: { persistenceKey: `owl-pro-columns:${window.location.pathname}:${key}`, persistenceType: 'localStorage' },
  };
}
