import { ProTable } from '@ant-design/pro-components/table';
import { useState, useEffect, useCallback } from 'react';
import { permissionApi } from '@/lib/api';
import { Tag } from 'antd';
import { BetaSchemaForm } from '@ant-design/pro-components/form';
import { queryFormProps } from '@/components/common/query-form-props';
import { useProTableProps } from '@/components/common/native-table';
import { PageHeader, PageShell, PageSurface, PageToolbar, PageWorkspace } from '@/components/layout/page-shell';
import { useListQuery } from '@/lib/hooks/use-list-query';

export default function PermissionsPage() {
  const [permissions, setPermissions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { draftFilters: searchValues, setDraftFilters: setSearchValues, appliedFilters, pagination, setPagination, submit: handleSearch, reset: handleReset, setTotal } = useListQuery();

  // 获取权限列表
  const fetchPermissions = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await permissionApi.getPermissions({
        search: appliedFilters.keyword || '',
        page: pagination.page,
        limit: pagination.pageSize
      });
      const permissionsData = response.data?.items || [];
      setPermissions(Array.isArray(permissionsData) ? permissionsData : []);

      // 更新分页信息
      if (response.data?.pagination) {
        setTotal(response.data.pagination.total || 0);
      }
    } catch (error) {
      console.error('获取权限列表失败:', error);
      setPermissions([]);
    } finally {
      setIsLoading(false);
    }
  }, [appliedFilters.keyword, pagination.page, pagination.pageSize, setTotal]);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  // 分页变化
  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  // 每页数量变化
  const handlePageSizeChange = (newPageSize) => {
    setPagination(prev => ({ ...prev, pageSize: newPageSize, page: 1 }));
  };

  // 操作类型徽章颜色
  const getActionBadge = (action) => {
    const actionMap = {
      create: { label: '创建', color: 'success' },
      read: { label: '查看', color: 'default' },
      update: { label: '更新', color: 'default' },
      delete: { label: '删除', color: 'error' },
    };
    const config = actionMap[action] || { label: action, color: 'default' };
    return <Tag variant="outlined" color={config.color}>{config.label}</Tag>;
  };

  // 搜索字段配置
  const searchFields = [
    {
      type: 'text',
      name: 'keyword',
      placeholder: '搜索权限名称、代码、资源...'
    }
  ];

  // 表格列配置
  const columns = [
    {
      key: 'name',
      label: '权限名称',
      cellClassName: 'font-medium'
    },
    {
      key: 'code',
      label: '权限代码',
      render: (value) => (
        <code className="text-sm bg-muted px-2 py-1 rounded">{value}</code>
      )
    },
    {
      key: 'resource',
      label: '资源',
      render: (value) => <Tag variant="outlined">{value}</Tag>
    },
    {
      key: 'action',
      label: '操作类型',
      render: (value) => getActionBadge(value)
    },
    {
      key: 'category',
      label: '分类',
      render: (value) => value || '-'
    },
    {
      key: 'description',
      label: '描述',
      cellClassName: 'max-w-xs truncate',
      render: (value) => value || '-'
    }
  ];

  const tableProps = useProTableProps({
    onRefresh: fetchPermissions,
    columns,
    data: permissions,
    loading: isLoading,
    pagination,
    onPageChange: handlePageChange,
    onPageSizeChange: handlePageSizeChange,
  });

  return (
    <PageShell>
      <PageHeader
        title="权限管理"
        description="维护系统权限标识和访问能力。"
      />
      <PageWorkspace>
        <PageToolbar>
        <BetaSchemaForm {...queryFormProps({
          fields: searchFields,
          values: searchValues,
          onChange: setSearchValues,
          onSearch: handleSearch,
          onReset: handleReset,
        })} />
        </PageToolbar>
        <PageSurface className="p-0">
        <ProTable {...tableProps} />
        </PageSurface>
      </PageWorkspace>
    </PageShell>
  );
}
