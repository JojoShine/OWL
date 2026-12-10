import { ProTable } from '@ant-design/pro-components/table';
import { Button as AntButton, Descriptions, Modal, Space, Switch, Tag } from 'antd';
import { connectModalDescription } from '@/lib/utils/modal-description';
import { getRequestErrorMessage } from '@/lib/utils/request-error';

import { useState, useEffect, useCallback } from 'react';
import { roleApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import RoleFormDialog from '@/components/roles/role-form-dialog';
import { toast } from '@/components/ui/toast';
import { BetaSchemaForm } from '@ant-design/pro-components/form';
import { queryFormProps } from '@/components/common/query-form-props';
import { useProTableProps } from '@/components/common/native-table';
import { RecordDetailsDialog } from '@/components/common/RecordDetailsDialog';
import { formatDateTime } from '@/lib/utils/date';
import { usePermission } from '@/lib/hooks/usePermission';
import { PageHeader, PageShell, PageSurface, PageToolbar, PageWorkspace } from '@/components/layout/page-shell';
import { useListQuery } from '@/lib/hooks/use-list-query';

export default function RolesPage() {
  const { canCreate, canUpdate, canDelete } = usePermission();
  const [roles, setRoles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { draftFilters: searchValues, setDraftFilters: setSearchValues, appliedFilters, pagination, setPagination, submit: handleSearch, reset: handleReset, setTotal } = useListQuery();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [viewingRoleId, setViewingRoleId] = useState(null);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState(null);

  // 获取角色列表
  const fetchRoles = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await roleApi.getRoles({
        search: appliedFilters.keyword || '',
        page: pagination.page,
        limit: pagination.pageSize
      });
      const rolesData = response.data?.items || [];
      setRoles(Array.isArray(rolesData) ? rolesData : []);

      // 更新分页信息
      if (response.data?.pagination) {
        setTotal(response.data.pagination.total || 0);
      }
    } catch (error) {
      console.error('获取角色列表失败:', error);
      setRoles([]);
    } finally {
      setIsLoading(false);
    }
  }, [appliedFilters.keyword, pagination.page, pagination.pageSize, setTotal]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  // 分页变化
  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  // 每页数量变化
  const handlePageSizeChange = (newPageSize) => {
    setPagination(prev => ({ ...prev, pageSize: newPageSize, page: 1 }));
  };

  // 新增角色
  const handleAdd = () => {
    setEditingRole(null);
    setIsDialogOpen(true);
  };

  // 编辑角色
  const handleEdit = (role) => {
    setEditingRole(role);
    setIsDialogOpen(true);
  };

  // 删除角色
  const handleDelete = (role) => {
    setRoleToDelete(role);
    setConfirmDialogOpen(true);
  };

  // 确认删除角色
  const handleConfirmDelete = async () => {
    if (!roleToDelete) return;

    try {
      await roleApi.deleteRole(roleToDelete.id);
      toast.success('删除角色成功');
      fetchRoles();
    } catch (error) {
      console.error('删除角色失败:', error);
      const errorMessage = getRequestErrorMessage(error, '删除失败');
      toast.requestError(error, errorMessage);
    } finally {
      setRoleToDelete(null);
    }
  };

  // 切换角色状态（乐观更新，避免页面闪烁）
  const handleToggleStatus = async (role) => {
    const newStatus = role.status === 'active' ? 'inactive' : 'active';
    const prevStatus = role.status;
    // 先更新本地状态
    setRoles(prev => prev.map(r => r.id === role.id ? { ...r, status: newStatus } : r));
    try {
      await roleApi.updateRole(role.id, { status: newStatus });
      toast.success(newStatus === 'active' ? '已启用' : '已禁用');
    } catch (error) {
      // 失败回滚
      setRoles(prev => prev.map(r => r.id === role.id ? { ...r, status: prevStatus } : r));
      console.error('切换状态失败:', error);
      toast.requestError(error, getRequestErrorMessage(error, '操作失败'));
    }
  };

  // 状态徽章颜色
  const getStatusBadge = (status) => {
    const statusMap = {
      active: { label: '启用', color: 'success' },
      inactive: { label: '禁用', color: 'default' },
    };
    const config = statusMap[status] || statusMap.inactive;
    return <Tag variant="outlined" color={config.color}>{config.label}</Tag>;
  };

  const renderRoleDetails = (role) => <Descriptions size="small" bordered column={{ xs: 1, sm: 2 }} items={[
    { key: 'name', label: '角色名称', children: role.name || '-' },
    { key: 'code', label: '角色代码', children: role.code || '-' },
    { key: 'status', label: '状态', children: getStatusBadge(role.status) },
    { key: 'sort', label: '排序', children: role.sort ?? '-' },
    { key: 'created_at', label: '创建时间', children: formatDateTime(role.createdAt ?? role.created_at) },
    { key: 'updated_at', label: '更新时间', children: formatDateTime(role.updatedAt ?? role.updated_at) },
    { key: 'description', label: '描述', span: 'filled', children: role.description || '-' },
    { key: 'permissions', label: '已分配权限', span: 'filled', children: role.permissions?.length
      ? <Space wrap size={[8, 4]}>{role.permissions.map((permission) => (
          <Tag key={permission.id} variant="outlined">
            {permission.name}{permission.code && <code className="ms-1 text-muted-foreground">{permission.code}</code>}
          </Tag>
        ))}</Space>
      : '未分配权限' },
    { key: 'menus', label: '已分配菜单', span: 'filled', children: role.menus?.length
      ? <Space wrap size={[8, 4]}>{role.menus.map((menu) => (
          <Tag key={menu.id} variant="outlined">
            {menu.name}{menu.path && <code className="ms-1 text-muted-foreground">{menu.path}</code>}
          </Tag>
        ))}</Space>
      : '未分配菜单' },
  ]} />;

  // 搜索字段配置
  const searchFields = [
    {
      type: 'text',
      name: 'keyword',
      placeholder: '搜索角色名称、代码...'
    }
  ];

  // 表格列配置
  const columns = [
    {
      key: 'name',
      label: '角色名称',
      cellClassName: 'font-medium'
    },
    {
      key: 'code',
      label: '角色代码',
      render: (value) => (
        <code className="text-sm bg-muted px-2 py-1 rounded">{value}</code>
      )
    },
    {
      key: 'description',
      label: '描述',
      cellClassName: 'max-w-xs truncate',
      render: (value) => value || '-'
    },
    {
      key: 'status',
      label: '状态',
      render: (value, row) => (
        <Space size="small">
          <Switch
            size="small"
            checked={value === 'active'}
            onChange={() => handleToggleStatus(row)}
            disabled={!canUpdate('role')}
            aria-label={`切换角色 ${row.name} 状态`}
          />
          {getStatusBadge(value)}
        </Space>
      )
    },
    {
      key: 'sort',
      label: '排序'
    },
    {
      key: 'created_at',
      label: '创建时间',
      render: (value) => value ? new Date(value).toLocaleDateString('zh-CN') : '-'
    }
  ];

  const tableProps = useProTableProps({
    onRefresh: fetchRoles,
    columns,
    data: roles,
    loading: isLoading,
    pagination,
    onPageChange: handlePageChange,
    onPageSizeChange: handlePageSizeChange,
    actions: (role) => (
      <>
        <AntButton type="link" size="small" autoInsertSpace={false}
          onClick={() => setViewingRoleId(role.id)} aria-label={`查看角色 ${role.name}`}>查看</AntButton>
        {canUpdate('role') &&  (
          <AntButton type="link" size="small" autoInsertSpace={false} onClick={() => handleEdit(role)}>编辑</AntButton>
        )}
        {canDelete('role') && role.code !== 'super_admin' && (
          <AntButton type="link" danger size="small" autoInsertSpace={false} onClick={() => handleDelete(role)}>删除</AntButton>
        )}
      </>
    ),
  });

  return (
    <PageShell>
      <PageHeader
        title="角色管理"
        description="配置角色及其关联权限范围。"
        actions={
          canCreate('role') ? (
            <Button onClick={handleAdd}>
              <Plus className="h-4 w-4 mr-2" />
              新增角色
            </Button>
          ) : null
        }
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

      {viewingRoleId != null && <RecordDetailsDialog
        key={viewingRoleId}
        recordId={viewingRoleId}
        title="角色详情"
        request={roleApi.getRole}
        renderDetails={renderRoleDetails}
        onClose={() => setViewingRoleId(null)}
      />}

      {/* 角色表单弹窗 */}
      <RoleFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        role={editingRole}
        onSuccess={fetchRoles}
      />

      {/* 确认删除对话框 */}
      <Modal
        panelRef={connectModalDescription}
        open={confirmDialogOpen}
        title="确认删除角色"
        centered
        width={425}
        closable={false}
        okText="删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        onCancel={() => setConfirmDialogOpen(false)}
        onOk={() => { handleConfirmDelete(); setConfirmDialogOpen(false); }}
      >
        <p data-modal-description className="text-muted-foreground">{roleToDelete
            ? `确定要删除角色 "${roleToDelete.name}" 吗？此操作无法撤销。`
            : ''}</p>
      </Modal>
    </PageShell>
  );
}
