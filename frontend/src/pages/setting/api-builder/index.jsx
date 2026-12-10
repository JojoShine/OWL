import { ProTable } from '@ant-design/pro-components/table';
import { Button as AntButton, Modal, Tag } from 'antd';
import { connectModalDescription } from '@/lib/utils/modal-description';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from '@/lib/navigation';
import { apiBuilderApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Plus, Key } from 'lucide-react';
import { toast } from '@/components/ui/toast';
import ApiKeysDialog from '@/components/api-builder/api-keys-dialog';
import TestInterfaceDialog from '@/components/api-builder/test-interface-dialog';
import { getFullApiUrl } from '@/lib/utils/api-url';
import { BetaSchemaForm } from '@ant-design/pro-components/form';
import { queryFormProps } from '@/components/common/query-form-props';
import { useProTableProps } from '@/components/common/native-table';
import { PageHeader, PageShell, PageSurface, PageToolbar, PageWorkspace } from '@/components/layout/page-shell';
import { useListQuery } from '@/lib/hooks/use-list-query';

const actionColumn = { key: 'interface-actions', width: 244, minWidth: 244, disable: false, fixed: 'right' };

// 格式化日期的辅助函数
const formatDate = (dateString) => {
  if (!dateString) return '-';
  try {
    return new Date(dateString).toLocaleString('zh-CN');
  } catch (error) {
    return dateString; // 如果格式化失败，直接返回原值
  }
};

export default function ApiBuilderPage() {
  const router = useRouter();
  const [interfaces, setInterfaces] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { draftFilters: searchValues, setDraftFilters: setSearchValues, appliedFilters, pagination, setPagination, submit: handleSearch, reset: handleReset, setTotal } = useListQuery();
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [interfaceToDelete, setInterfaceToDelete] = useState(null);
  const [keysDialogOpen, setKeysDialogOpen] = useState(false);
  const [testDialogOpen, setTestDialogOpen] = useState(false);
  const [selectedInterface, setSelectedInterface] = useState(null);

  // 获取接口列表
  const fetchInterfaces = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await apiBuilderApi.getInterfaces({
        page: pagination.page,
        limit: pagination.pageSize,
        search: appliedFilters.keyword || '',
        status: appliedFilters.status || undefined,
      });

      setInterfaces(response.data?.items || []);
      setTotal(response.data?.pagination?.total || 0);
    } catch (error) {
      console.error('获取接口列表失败:', error);
      toast.requestError(error, '获取接口列表失败');
    } finally {
      setIsLoading(false);
    }
  }, [appliedFilters.keyword, appliedFilters.status, pagination.page, pagination.pageSize, setTotal]);

  useEffect(() => {
    fetchInterfaces();
  }, [fetchInterfaces]);

  const handleCreate = () => {
    router.push('/setting/api-builder/edit/new');
  };

  const handleEdit = (id) => {
    router.push(`/setting/api-builder/edit/${id}`);
  };

  const handleDelete = (interface_) => {
    setInterfaceToDelete(interface_);
    setConfirmDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!interfaceToDelete) return;

    try {
      await apiBuilderApi.deleteInterface(interfaceToDelete.id);
      toast.success('接口已删除');
      setConfirmDialogOpen(false);
      fetchInterfaces();
    } catch (error) {
      console.error('删除接口失败:', error);
      toast.requestError(error, '删除接口失败');
    }
  };

  const handleManageKeys = (interface_) => {
    setSelectedInterface(interface_);
    setKeysDialogOpen(true);
  };

  const handleTest = (interface_) => {
    setSelectedInterface(interface_);
    setTestDialogOpen(true);
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await apiBuilderApi.updateInterface(id, { status: newStatus });
      toast.success('状态已更新');
      fetchInterfaces();
    } catch (error) {
      console.error('更新状态失败:', error);
      toast.requestError(error, '更新状态失败');
    }
  };

  const getStatusBadge = (status) => {
    return (
      <Tag variant="outlined" color={status === 'active' ? 'success' : 'default'}>
        {status === 'active' ? '启用' : '禁用'}
      </Tag>
    );
  };

  const getMethodBadge = (method) => {
    const colors = {
      GET: 'blue',
      POST: 'green',
      PUT: 'gold',
      DELETE: 'red',
      PATCH: 'purple',
    };
    return (
      <Tag variant="outlined" color={colors[method]}>{method}</Tag>
    );
  };

  // 搜索字段配置
  const searchFields = [
    {
      type: 'text',
      name: 'keyword',
      placeholder: '搜索接口名称、端点...'
    },
    {
      type: 'select',
      name: 'status',
      placeholder: '选择状态',
      options: [
        { value: '', label: '全部状态' },
        { value: 'active', label: '启用' },
        { value: 'inactive', label: '禁用' }
      ]
    }
  ];

  // 表格列配置
  const columns = [
    {
      key: 'name',
      label: '接口名称',
      minWidth: 120,
      cellClassName: 'font-medium',
      render: (value) => <span className="[overflow-wrap:anywhere]">{value ?? '-'}</span>
    },
    {
      key: 'endpoint',
      label: '端点',
      minWidth: 160,
      cellClassName: 'font-mono text-sm',
      render: (value) => {
        const url = getFullApiUrl(value);
        return <span className="line-clamp-2 [overflow-wrap:anywhere]" title={url}>{url}</span>;
      }
    },
    {
      key: 'version',
      label: '版本',
      width: 80,
      minWidth: 80,
      render: (value) => `V${value}`
    },
    {
      key: 'method',
      label: '请求方式',
      width: 108,
      minWidth: 108,
      render: (value) => getMethodBadge(value)
    },
    {
      key: 'status',
      label: '状态',
      width: 88,
      minWidth: 88,
      render: (value, record) => (
        <button
          onClick={() => handleStatusChange(record.id, value === 'active' ? 'inactive' : 'active')}
          className="cursor-pointer"
        >
          {getStatusBadge(value)}
        </button>
      )
    },
    {
      key: 'createdAt',
      label: '创建时间',
      width: 176,
      minWidth: 176,
      cellClassName: 'text-sm text-muted-foreground',
      render: (value, record) => formatDate(value || record.created_at)
    }
  ];

  const tableProps = useProTableProps({
    onRefresh: fetchInterfaces,
    columns,
    data: interfaces,
    loading: isLoading,
    pagination,
    onPageChange: (page) => setPagination((prev) => ({ ...prev, page })),
    onPageSizeChange: (pageSize) => setPagination((prev) => ({ ...prev, pageSize, page: 1 })),
    actionColumn,
    actions: (interface_) => (
      <>
        <AntButton type="link" size="small" autoInsertSpace={false} onClick={() => handleTest(interface_)}>测试</AntButton>
        <AntButton type="link" size="small" autoInsertSpace={false} onClick={() => handleManageKeys(interface_)}>调用说明</AntButton>
        <AntButton type="link" size="small" autoInsertSpace={false} onClick={() => handleEdit(interface_.id)}>编辑</AntButton>
        <AntButton type="link" danger size="small" autoInsertSpace={false} onClick={() => handleDelete(interface_)}>删除</AntButton>
      </>
    ),
  });

  return (
    <PageShell>
      <PageHeader
        title="接口开发"
        description="管理通过 SQL 生成的动态 API 接口"
        actions={(
          <>
            <Button onClick={() => router.push('/setting/api-builder/keys')} size="lg" className="sm:w-auto" variant="outline">
              <Key className="h-4 w-4 mr-1" />
              接口密钥
            </Button>
            <Button onClick={handleCreate} size="lg" className="sm:w-auto">
              <Plus className="h-4 w-4 mr-1" />
              新增
            </Button>
          </>
        )}
      />
      <PageWorkspace>
        <PageToolbar>
          {/* 搜索栏 */}
          <BetaSchemaForm {...queryFormProps({
            fields: searchFields,
            values: searchValues,
            onChange: setSearchValues,
            onSearch: handleSearch,
            onReset: handleReset,
          })} />
        </PageToolbar>

        <PageSurface className="p-0">
          <ProTable
            {...tableProps}
            columnsState={{ ...tableProps.columnsState, defaultValue: { [actionColumn.key]: { fixed: actionColumn.fixed } } }}
            tableLayout="auto"
            scroll={{ x: '100%' }}
          />
        </PageSurface>
      </PageWorkspace>

      {/* 删除确认对话框 */}
      <Modal
        panelRef={connectModalDescription}
        open={confirmDialogOpen}
        title="确认删除接口"
        centered
        width={425}
        closable={false}
        okText="删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        onCancel={() => setConfirmDialogOpen(false)}
        onOk={() => { handleConfirmDelete(); setConfirmDialogOpen(false); }}
      >
        <p data-modal-description className="text-muted-foreground">{interfaceToDelete
            ? `确定要删除接口 "${interfaceToDelete.name}" 吗？此操作无法撤销。`
            : ''}</p>
      </Modal>

      {/* API密钥管理对话框 */}
      {selectedInterface && (
        <ApiKeysDialog
          open={keysDialogOpen}
          onOpenChange={setKeysDialogOpen}
          interface_={selectedInterface}
        />
      )}

      {/* 测试接口对话框 */}
      {selectedInterface && (
        <TestInterfaceDialog
          open={testDialogOpen}
          onOpenChange={setTestDialogOpen}
          interface_={selectedInterface}
        />
      )}
    </PageShell>
  );
}
