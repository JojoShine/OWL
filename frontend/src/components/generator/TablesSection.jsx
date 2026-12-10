import { Button as AntButton, Tag } from 'antd';
import { ProTable } from '@ant-design/pro-components/table';
import { Button } from '@/components/ui/button';
import { BetaSchemaForm } from '@ant-design/pro-components/form';
import { queryFormProps } from '@/components/common/query-form-props';
import { useProTableProps } from '@/components/common/native-table';
import {
  PageSurface,
  PageToolbar,
  PageWorkspace,
} from '@/components/layout/page-shell';
import { PlusIcon, RefreshCwIcon } from 'lucide-react';

const searchFields = [
  {
    type: 'text',
    name: 'keyword',
    placeholder: '搜索表名...',
  },
];

export default function TablesSection({
  tables,
  loading,
  searchValues,
  onSearchValuesChange,
  onSearch,
  onReset,
  onRefresh,
  onCreateTable,
  onInitialize,
  onCheckAudit,
  pagination,
  onPageChange,
  onPageSizeChange,
}) {
  const columns = [
    {
      key: 'tableName',
      label: '表名',
      cellClassName: 'font-mono',
    },
    {
      key: 'comment',
      label: '注释',
      render: (value) => value || '-',
    },
    {
      key: 'columnCount',
      label: '字段数',
      numeric: true,
    },
    {
      key: 'isGenerated',
      label: '状态',
      render: (value) => (
        value
          ? <Tag variant="outlined" color="success">已生成</Tag>
          : <Tag variant="outlined">未生成</Tag>
      ),
    },
  ];

  const renderActions = (table) => (
    <>
      {!table.tableName.startsWith('owl_') && !table.auditFieldsComplete && (
        <AntButton type="link" size="small" autoInsertSpace={false} onClick={() => onCheckAudit(table.tableName)} disabled={loading}>补全审计字段</AntButton>
      )}
      <AntButton type="link" size="small" autoInsertSpace={false} onClick={() => onInitialize(table.tableName)} disabled={table.isGenerated || loading}>初始化配置</AntButton>
    </>
  );

  const tableProps = useProTableProps({
    onRefresh,
    columns,
    data: tables,
    loading,
    pagination,
    onPageChange,
    onPageSizeChange,
    rowKey: "tableName",
    actions: renderActions,
  });

  return (
    <PageWorkspace>
      <PageToolbar>
        <BetaSchemaForm {...queryFormProps({
          fields: searchFields,
          values: searchValues,
          onChange: onSearchValuesChange,
          onSearch: onSearch,
          onReset: onReset,
          rightActions: (
            <div className="flex gap-2">
              <Button className="h-10" onClick={onRefresh} variant="outline">
                <RefreshCwIcon className="h-4 w-4" />
                刷新
              </Button>
              <Button className="h-10" onClick={onCreateTable}>
                <PlusIcon className="h-4 w-4" />
                新建业务表
              </Button>
            </div>
          ),
        })} />
      </PageToolbar>
      <PageSurface className="p-0">
        <ProTable {...tableProps} />
      </PageSurface>
    </PageWorkspace>
  );
}
