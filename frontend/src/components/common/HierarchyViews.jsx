import { useMemo, useState } from 'react';
import { Button, Segmented, Space, Spin } from 'antd';
import { ProTable } from '@ant-design/pro-components/table';
import { FolderTree, List } from 'lucide-react';
import { TreeView } from './TreeView';
import { useProTableProps } from './native-table';

const viewOptions = [
  { value: 'tree', label: '树形', icon: <FolderTree size={15} /> },
  { value: 'list', label: '列表', icon: <List size={15} /> },
];

function flattenHierarchy(nodes, parentName = '') {
  return nodes.flatMap(({ children = [], ...node }) => [
    { ...node, parentName },
    ...flattenHierarchy(children ?? [], node.name),
  ]);
}

export function HierarchyViews({ data, columns, actions, renderNode, loading, empty, onRefresh, expandedIds, onExpandedIdsChange }) {
  const [view, setView] = useState('tree');
  const rows = useMemo(() => flattenHierarchy(data), [data]);
  const tableProps = useProTableProps({
    columns,
    data: rows,
    actions,
    actionColumn: { width: 214 },
    loading,
    onRefresh,
  });

  const toggleExpanded = (id) => {
    const next = new Set(expandedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onExpandedIdsChange(next);
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Segmented aria-label="展示形态" options={viewOptions} value={view} onChange={setView} />
        {view === 'tree' && (
          <Space wrap size="small">
            <Button size="small" style={{ fontWeight: 400 }} disabled={!rows.length}
              onClick={() => onExpandedIdsChange(new Set(rows.map(({ id }) => id)))}>全部展开</Button>
            <Button size="small" style={{ fontWeight: 400 }} disabled={!expandedIds.size}
              onClick={() => onExpandedIdsChange(new Set())}>全部收起</Button>
          </Space>
        )}
      </div>
      {view === 'list' ? (
        <ProTable {...tableProps}
          locale={{ emptyText: loading ? null : empty }}
          pagination={{ defaultPageSize: 10, showSizeChanger: true, pageSizeOptions: [10, 20, 50] }}
        />
      ) : (
        <div className="px-4 pb-3">
          {loading ? <div className="py-6 text-center"><Spin /></div> : !data.length ? empty : (
            <TreeView
              data={data}
              expandedIds={expandedIds}
              onToggleExpand={toggleExpanded}
              renderNode={(node) => renderNode(node, actions?.(node))}
            />
          )}
        </div>
      )}
    </>
  );
}
