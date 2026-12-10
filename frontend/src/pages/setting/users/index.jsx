import { getRequestErrorMessage } from '@/lib/utils/request-error';

import { useCallback, useEffect, useRef, useState } from 'react';
import { departmentApi, userApi } from '@/lib/api';
import { Plus } from 'lucide-react';
import UserFormDialog from '@/components/users/user-form-dialog';
import { Alert, Button, Descriptions, Empty, Modal, Space, Switch, Tag, Typography } from 'antd';
import { BetaSchemaForm } from '@ant-design/pro-components/form';
import { ProTable } from '@ant-design/pro-components/table';
import { toast } from '@/components/ui/toast';
import { pageListTableProps, proTableOptions, tablePagination } from '@/components/common/native-table';
import { queryFormProps } from '@/components/common/query-form-props';
import { RecordDetailsDialog } from '@/components/common/RecordDetailsDialog';
import { formatDateTime } from '@/lib/utils/date';
import { usePermission } from '@/lib/hooks/usePermission';
import PlainAccessButton from '@/components/sensitive-fields/plain-access-button';
import { PageHeader, PageShell, PageSurface, PageToolbar, PageWorkspace } from '@/components/layout/page-shell';
import { useListQuery } from '@/lib/hooks/use-list-query';

const userStatuses = {
  active: { text: '正常', color: 'success' },
  inactive: { text: '禁用', color: 'default' },
  banned: { text: '封禁', color: 'warning' },
};

const accessLevelLabels = {
  SELF: '本人数据', DEPARTMENT: '本部门及下级部门数据', ALL: '所有数据',
};

function userStatusTag(status) {
  const { color, text } = userStatuses[status] ?? userStatuses.active;
  return <Tag variant="outlined" color={color}>{text}</Tag>;
}

async function requestUserDetails(id, config) {
  const response = await userApi.getUser(id, config);
  const user = response.data;
  if (!user?.department_id || user.department?.name) return response;
  const department = await departmentApi.getDepartment(user.department_id, config).catch(() => null);
  return { ...response, data: { ...user, department: department?.data } };
}

function renderUserDetails(user) {
  return <Descriptions size="small" bordered column={{ xs: 1, sm: 2 }} items={[
    { key: 'username', label: '用户名', children: user.username || '-' },
    { key: 'real_name', label: '真实姓名', children: user.real_name || '-' },
    { key: 'email', label: '邮箱', children: user.email || '-' },
    { key: 'phone', label: '手机号', children: user.phone || '-' },
    { key: 'status', label: '状态', children: userStatusTag(user.status) },
    { key: 'department', label: '所属部门', children: user.department?.name || user.department_id || '-' },
    { key: 'access', label: '数据查询权限', children: accessLevelLabels[user.access_level] ?? user.access_level ?? '-' },
    { key: 'last_login', label: '最后登录', children: formatDateTime(user.last_login_at) },
    { key: 'last_login_ip', label: '最后登录 IP', children: user.last_login_ip || '-' },
    { key: 'created_at', label: '创建时间', children: formatDateTime(user.createdAt ?? user.created_at) },
    { key: 'updated_at', label: '更新时间', children: formatDateTime(user.updatedAt ?? user.updated_at) },
    { key: 'roles', label: '所属角色', span: 'filled', children: user.roles?.length
      ? <Space wrap>{user.roles.map((role) => <Tag key={role.id} variant="outlined">{role.name || role.code}</Tag>)}</Space>
      : '未分配角色' },
  ]} />;
}

const searchFields = [
  { type: 'text', name: 'keyword', placeholder: '搜索用户名、邮箱...' },
  {
    type: 'select',
    name: 'status',
    placeholder: '选择状态',
    options: [
      { value: 'all', label: '全部状态' },
      ...Object.entries(userStatuses).map(([value, { text }]) => ({ value, label: text })),
    ],
  },
];

export default function UsersPage() {
  const { canCreate, canUpdate, canDelete } = usePermission();
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [pendingStatus, setPendingStatus] = useState(new Set());
  const statusRequests = useRef(new Set());
  const deleteRequest = useRef(false);
  const {
    draftFilters, setDraftFilters, appliedFilters, queryVersion, pagination,
    setPagination, submit: handleSearch, reset: handleReset, setTotal,
  } = useListQuery();
  const [userSort, setUserSort] = useState({});
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [viewingUserId, setViewingUserId] = useState(null);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const latestRequestId = useRef(0);

  // 获取用户列表
  const fetchUsers = useCallback(async ({
    search = appliedFilters.keyword?.trim() || '',
    page = pagination.page,
    limit = pagination.pageSize,
  } = {}) => {
    const requestId = ++latestRequestId.current;
    setIsLoading(true);
    setLoadError('');
    try {
      const response = await userApi.getUsers({
        search, page, limit,
        ...(appliedFilters.status && { status: appliedFilters.status }),
        ...(userSort.order && { sort: userSort.field, order: userSort.order === 'ascend' ? 'ASC' : 'DESC' }),
      }, { errorMode: 'inline' });
      if (requestId !== latestRequestId.current) return;

      const usersData = response.data?.items || [];
      setUsers(Array.isArray(usersData) ? usersData : []);

      // 更新分页信息
      if (response.data?.pagination) {
        const total = response.data.pagination.total || 0;
        setTotal(total);
        const lastPage = Math.max(1, Math.ceil(total / limit));
        if (page > lastPage) setPagination((previous) => ({ ...previous, page: lastPage }));
      }
    } catch (error) {
      if (requestId !== latestRequestId.current) return;
      setLoadError(getRequestErrorMessage(error, '用户列表加载失败，请重试'));
    } finally {
      if (requestId === latestRequestId.current) setIsLoading(false);
    }
  }, [appliedFilters.keyword, appliedFilters.status, pagination.page, pagination.pageSize, setTotal, setPagination, userSort]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers, queryVersion]);

  // 分页变化
  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  // 每页数量变化
  const handlePageSizeChange = (newPageSize) => {
    setPagination(prev => ({ ...prev, pageSize: newPageSize, page: 1 }));
  };

  // 新增用户
  const handleAdd = () => {
    setEditingUser(null);
    setIsDialogOpen(true);
  };

  // 编辑用户
  const handleEdit = (user) => {
    setEditingUser(user);
    setIsDialogOpen(true);
  };

  // 删除用户
  const handleDelete = (user) => {
    setUserToDelete(user);
    setDeleteError('');
    setConfirmDialogOpen(true);
  };

  // 确认删除用户
  const handleConfirmDelete = async () => {
    if (!userToDelete || deleteRequest.current) return;
    deleteRequest.current = true;
    setDeleting(true);
    setDeleteError('');
    try {
      await userApi.deleteUser(userToDelete.id, { errorMode: 'inline' });
      toast.success('删除用户成功');
      setConfirmDialogOpen(false);
      setUserToDelete(null);
      await fetchUsers();
    } catch (error) {
      setDeleteError(getRequestErrorMessage(error, '删除失败，请重试'));
    } finally {
      deleteRequest.current = false;
      setDeleting(false);
    }
  };

  // 切换用户状态（乐观更新，避免页面闪烁）
  const handleToggleStatus = async (user) => {
    if (statusRequests.current.has(user.id)) return;
    statusRequests.current.add(user.id);
    setPendingStatus(new Set(statusRequests.current));
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    const prevStatus = user.status;
    // 先更新本地状态
    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, status: newStatus } : u));
    try {
      await userApi.updateUser(user.id, { status: newStatus });
      toast.success(newStatus === 'active' ? '已启用' : '已禁用');
      if (appliedFilters.status) await fetchUsers();
    } catch (error) {
      // 失败回滚
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, status: prevStatus } : u));
      console.error('切换状态失败:', error);
      toast.requestError(error, getRequestErrorMessage(error, '操作失败'));
    } finally {
      statusRequests.current.delete(user.id);
      setPendingStatus(new Set(statusRequests.current));
    }
  };

  // 判断数据是否已脱敏
  const isMasked = (value, fieldName) => {
    if (!value) return false;
    
    const strValue = String(value);
    
    // 邮箱脱敏特征：包含 *** 或 * 符号
    if (fieldName === 'email') {
      return strValue.includes('***') || (strValue.includes('*') && strValue.includes('@'));
    }
    
    // 手机号脱敏特征：包含 **** 或中间有星号
    if (fieldName === 'phone') {
      return strValue.includes('****') || strValue.includes('***');
    }
    
    // 通用判断：如果包含多个连续星号，认为是脱敏数据
    return strValue.includes('***') || strValue.includes('****');
  };

  // 表格列配置
  const columns = [
    {
      dataIndex: 'username',
      title: '用户',
      sorter: true,
      sortOrder: userSort.field === 'username' ? userSort.order : null,
      render: (_, record) => (
        <Space orientation="vertical" size={0}>
          <Typography.Text strong>{record.username || '-'}</Typography.Text>
          {record.real_name && (
            <Typography.Text type="secondary">{record.real_name}</Typography.Text>
          )}
        </Space>
      )
    },
    {
      dataIndex: 'email',
      title: '邮箱',
      sorter: true,
      sortOrder: userSort.field === 'email' ? userSort.order : null,
      render: (_, record) => (
        <div className="flex items-center gap-2">
          <span>{record.email || '-'}</span>
          {isMasked(record.email, 'email') && (
            <PlainAccessButton 
              tableName="owl_users" 
              fieldName="email"
              recordId={String(record.id)}
              onSuccess={fetchUsers}
            />
          )}
        </div>
      )
    },
    {
      dataIndex: 'phone',
      title: '手机号',
      render: (_, record) => (
        <div className="flex items-center gap-2">
          <span>{record.phone || '-'}</span>
          {isMasked(record.phone, 'phone') && (
            <PlainAccessButton 
              tableName="owl_users" 
              fieldName="phone"
              recordId={String(record.id)}
              onSuccess={fetchUsers}
            />
          )}
        </div>
      )
    },
    {
      dataIndex: 'status',
      title: '状态',
      render: (_, row) => (
        <Space>
          <Switch
            size="small"
            checked={row.status === 'active'}
            onChange={() => handleToggleStatus(row)}
            disabled={!canUpdate('user') || pendingStatus.has(row.id)}
            aria-label={`切换用户 ${row.username} 状态`}
          />
          {userStatusTag(row.status)}
        </Space>
      ),
    },
    {
      dataIndex: 'last_login_at',
      title: '最后登录',
      render: (_, { last_login_at }) => last_login_at ? new Date(last_login_at).toLocaleString('zh-CN') : '-'
    },
    {
      key: 'actions',
      title: '操作',
      align: 'right',
      valueType: 'option',
      disable: true,
      render: (_, user) => (
        <Space size={4}>
          <Button type="link" size="small" autoInsertSpace={false}
            onClick={() => setViewingUserId(user.id)} aria-label={`查看用户 ${user.username}`}>查看</Button>
          {canUpdate('user') && (
            <Button type="link" size="small" autoInsertSpace={false}
              onClick={() => handleEdit(user)} aria-label={`编辑用户 ${user.username}`}>编辑</Button>
          )}
          {canDelete('user') && (
            <Button type="link" danger size="small" autoInsertSpace={false}
              onClick={() => handleDelete(user)} aria-label={`删除用户 ${user.username}`}>删除</Button>
          )}
        </Space>
      ),
    },
  ];

  const emptyText = loadError
    ? '暂时无法显示数据'
    : appliedFilters.keyword || appliedFilters.status ? '没有找到匹配的用户，请调整筛选条件' : '暂无用户';

  return (
    <PageShell>
      <PageHeader
        title="用户管理"
        description="管理系统用户账号、访问状态与数据权限。"
        meta={<span className="text-sm text-muted-foreground">共 {pagination.total} 位用户</span>}
        actions={
          canCreate('user') ? (
            <Button type="primary" icon={<Plus className="h-4 w-4" />} onClick={handleAdd}>
              新增用户
            </Button>
          ) : null
        }
      />
      <PageWorkspace>
        <PageToolbar>
          <BetaSchemaForm {...queryFormProps({
            fields: searchFields,
            values: draftFilters,
            onChange: setDraftFilters,
            onSearch: handleSearch,
            onReset: handleReset,
          })} />
        </PageToolbar>
        <PageSurface className="p-0">
          {loadError && (
            <Alert className="mx-4 mt-4" type="error" showIcon title="用户列表加载失败"
              description={loadError} role="alert"
              action={<Button autoInsertSpace={false} size="small" onClick={() => fetchUsers()}>重试</Button>} />
          )}
          <ProTable
            {...pageListTableProps}
            rowKey="id"
            columns={columns}
            columnsState={{ persistenceKey: 'owl-users-pro-columns', persistenceType: 'localStorage' }}
            search={false}
            options={proTableOptions(fetchUsers)}
            onChange={(_, __, sorter, extra) => {
              if (extra.action !== 'sort') return;
              setUserSort({ field: sorter.field, order: sorter.order });
              handlePageChange(1);
            }}
            dataSource={users}
            loading={isLoading}
            onRow={() => ({ inert: isLoading || undefined })}
            scroll={{ x: 840 }}
            pagination={tablePagination(pagination, handlePageChange, handlePageSizeChange)}
            locale={{ emptyText: isLoading ? null : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} /> }}
            footer={pagination.total === 0 ? () => <Typography.Text type="secondary">共 0 条记录</Typography.Text> : undefined}
          />
        </PageSurface>
      </PageWorkspace>

      {viewingUserId != null && <RecordDetailsDialog
        key={viewingUserId}
        recordId={viewingUserId}
        title="用户详情"
        request={requestUserDetails}
        renderDetails={renderUserDetails}
        onClose={() => setViewingUserId(null)}
      />}

      {/* 用户表单弹窗 */}
      <UserFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        user={editingUser}
        onSuccess={fetchUsers}
      />

      <Modal open={confirmDialogOpen} centered title="确认删除用户" width={420}
        onCancel={() => { if (!deleteRequest.current) setConfirmDialogOpen(false); }}
        closable={!deleting} keyboard={!deleting} mask={{ closable: false }}
        footer={<><Button autoInsertSpace={false} disabled={deleting} onClick={() => setConfirmDialogOpen(false)}>取消</Button><Button autoInsertSpace={false} danger type="primary" loading={deleting} disabled={deleting} onClick={handleConfirmDelete}>删除</Button></>}>
        <p className="break-words">{userToDelete ? `确定要删除用户「${userToDelete.username}」吗？此操作无法撤销。` : ''}</p>
        {deleteError && <Alert type="error" title={deleteError} role="alert" className="mt-4" />}
      </Modal>
    </PageShell>
  );
}
