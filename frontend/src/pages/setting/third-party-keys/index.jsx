import { ProTable } from '@ant-design/pro-components/table';
import { Button as AntButton, Modal, Tag } from 'antd';
import { connectModalDescription } from '@/lib/utils/modal-description';
import { getRequestErrorMessage } from '@/lib/utils/request-error';

import { useState, useEffect, useCallback } from 'react';
import { thirdPartyKeysApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Plus, BookOpen } from 'lucide-react';
import KeyFormDialog from '@/components/third-party-keys/key-form-dialog';
import SecretDisplayDialog from '@/components/third-party-keys/secret-display-dialog';
import SignatureGuideDialog from '@/components/third-party-keys/signature-guide-dialog';
import { toast } from '@/components/ui/toast';
import { BetaSchemaForm } from '@ant-design/pro-components/form';
import { queryFormProps } from '@/components/common/query-form-props';
import { useProTableProps } from '@/components/common/native-table';
import { PageHeader, PageShell, PageSurface, PageToolbar, PageWorkspace } from '@/components/layout/page-shell';
import { useListQuery } from '@/lib/hooks/use-list-query';

export default function ThirdPartyKeysPage() {
  const [keys, setKeys] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { draftFilters: searchValues, setDraftFilters: setSearchValues, appliedFilters, pagination, setPagination, submit: handleSearch, reset: handleReset, setTotal } = useListQuery();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingKey, setEditingKey] = useState(null);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [keyToDelete, setKeyToDelete] = useState(null);
  const [secretDialogOpen, setSecretDialogOpen] = useState(false);
  const [newKeyData, setNewKeyData] = useState(null);
  const [regenerateDialogOpen, setRegenerateDialogOpen] = useState(false);
  const [keyToRegenerate, setKeyToRegenerate] = useState(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [keyToChangeStatus, setKeyToChangeStatus] = useState(null);
  const [guideOpen, setGuideOpen] = useState(false);

  // 获取密钥列表
  const fetchKeys = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await thirdPartyKeysApi.getKeys({
        client_name: appliedFilters.keyword || '',
        status: appliedFilters.status === 'all' ? '' : (appliedFilters.status || ''),
        page: pagination.page,
        pageSize: pagination.pageSize
      });

      const keysData = response.data?.items || [];
      setKeys(Array.isArray(keysData) ? keysData : []);

      // 更新分页信息
      if (response.data?.pagination) {
        setTotal(response.data.pagination.total || 0);
      }
    } catch (error) {
      console.error('获取密钥列表失败:', error);
      setKeys([]);
    } finally {
      setIsLoading(false);
    }
  }, [appliedFilters.keyword, appliedFilters.status, pagination.page, pagination.pageSize, setTotal]);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  // 分页变化
  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  // 每页数量变化
  const handlePageSizeChange = (newPageSize) => {
    setPagination(prev => ({ ...prev, pageSize: newPageSize, page: 1 }));
  };

  // 新增密钥
  const handleAdd = () => {
    setEditingKey(null);
    setIsDialogOpen(true);
  };

  // 编辑密钥
  const handleEdit = (key) => {
    setEditingKey(key);
    setIsDialogOpen(true);
  };

  // 删除密钥
  const handleDelete = (key) => {
    setKeyToDelete(key);
    setConfirmDialogOpen(true);
  };

  // 确认删除密钥
  const handleConfirmDelete = async () => {
    if (!keyToDelete) return;

    try {
      await thirdPartyKeysApi.deleteKey(keyToDelete.id);
      toast.success('删除密钥成功');
      fetchKeys();
    } catch (error) {
      console.error('删除密钥失败:', error);
      const errorMessage = getRequestErrorMessage(error, '删除失败');
      toast.requestError(error, errorMessage);
    } finally {
      setKeyToDelete(null);
    }
  };

  // 重新生成密钥
  const handleRegenerate = (key) => {
    setKeyToRegenerate(key);
    setRegenerateDialogOpen(true);
  };

  // 确认重新生成密钥
  const handleConfirmRegenerate = async () => {
    if (!keyToRegenerate) return;

    try {
      const response = await thirdPartyKeysApi.regenerateSecret(keyToRegenerate.id);
      toast.success('重新生成密钥成功');

      // 显示新密钥
      setNewKeyData(response.data);
      setSecretDialogOpen(true);

      fetchKeys();
    } catch (error) {
      console.error('重新生成密钥失败:', error);
      const errorMessage = getRequestErrorMessage(error, '重新生成失败');
      toast.requestError(error, errorMessage);
    } finally {
      setKeyToRegenerate(null);
    }
  };

  // 改变状态
  const handleChangeStatus = (key) => {
    setKeyToChangeStatus(key);
    setStatusDialogOpen(true);
  };

  // 确认改变状态
  const handleConfirmChangeStatus = async () => {
    if (!keyToChangeStatus) return;

    try {
      const newStatus = keyToChangeStatus.status === 'active' ? 'inactive' : 'active';
      await thirdPartyKeysApi.changeStatus(keyToChangeStatus.id, { status: newStatus });
      toast.success(`密钥${newStatus === 'active' ? '启用' : '禁用'}成功`);
      fetchKeys();
    } catch (error) {
      console.error('改变密钥状态失败:', error);
      const errorMessage = getRequestErrorMessage(error, '操作失败');
      toast.requestError(error, errorMessage);
    } finally {
      setKeyToChangeStatus(null);
    }
  };

  // 创建成功回调
  const handleCreateSuccess = (createdKey) => {
    setNewKeyData(createdKey);
    setSecretDialogOpen(true);
    fetchKeys();
  };

  // 状态徽章颜色
  const getStatusBadge = (status, expiresAt) => {
    if (expiresAt && new Date(expiresAt) <= new Date()) {
      return <Tag variant="outlined" color="error">已过期</Tag>;
    }
    const statusMap = {
      active: { label: '启用', color: 'success' },
      inactive: { label: '禁用', color: 'default' },
    };
    const config = statusMap[status] || statusMap.active;
    return <Tag variant="outlined" color={config.color}>{config.label}</Tag>;
  };

  // 搜索字段配置
  const searchFields = [
    {
      type: 'text',
      name: 'keyword',
      placeholder: '搜索客户端名称...'
    },
    {
      type: 'select',
      name: 'status',
      placeholder: '选择状态',
      options: [
        { label: '全部状态', value: 'all' },
        { label: '启用', value: 'active' },
        { label: '禁用', value: 'inactive' },
      ]
    }
  ];

  // 表格列配置
  const columns = [
    {
      key: 'client_name',
      label: '外部系统',
      render: (value, row) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-medium">{value}</span>
          <span className="text-xs text-muted-foreground">{row.description || '未填写说明'}</span>
        </div>
      )
    },
    {
      key: 'api_key',
      label: 'API Key',
      render: (value) => (
        <code className="rounded bg-muted/60 px-2 py-1 text-xs">{value}</code>
      )
    },
    {
      key: 'scopes',
      label: '权限范围',
      render: (value = []) => (
        <div className="flex max-w-72 flex-wrap gap-1">
          {value.slice(0, 2).map((scope) => <Tag variant="outlined" key={scope}>{scope}</Tag>)}
          {value.length > 2 ? <Tag variant="outlined">+{value.length - 2}</Tag> : null}
        </div>
      )
    },
    {
      key: 'status',
      label: '状态',
      render: (value, row) => getStatusBadge(value, row.expires_at)
    },
    {
      key: 'expires_at',
      label: '有效期至',
      render: (value) => value ? new Date(value).toLocaleDateString('zh-CN') : '永久'
    },
    {
      key: 'last_used_at',
      label: '最后使用',
      render: (value) => value ? new Date(value).toLocaleString('zh-CN') : '-'
    }
  ];

  const tableProps = useProTableProps({
    onRefresh: fetchKeys,
    columns,
    data: keys,
    loading: isLoading,
    pagination,
    onPageChange: handlePageChange,
    onPageSizeChange: handlePageSizeChange,
    actions: (row) => (
      <>
        <AntButton type="link" size="small" autoInsertSpace={false} onClick={() => handleEdit(row)}>编辑</AntButton>
        <AntButton type="link" size="small" autoInsertSpace={false} onClick={() => handleChangeStatus(row)}>{row.status === 'active' ? '禁用' : '启用'}</AntButton>
        <AntButton type="link" size="small" autoInsertSpace={false} onClick={() => handleRegenerate(row)}>重新生成</AntButton>
        <AntButton type="link" danger size="small" autoInsertSpace={false} onClick={() => handleDelete(row)}>删除</AntButton>
      </>
    ),
  });

  return (
    <PageShell>
      <PageHeader
        title="第三方签名密钥"
        description="管理后台系统整合、数据同步和开放接口的 HMAC 签名凭证。"
        meta={<span className="text-sm text-muted-foreground">共 {pagination.total} 个</span>}
        actions={<>
          <Button variant="outline" onClick={() => setGuideOpen(true)}><BookOpen className="h-4 w-4" />接入说明</Button>
          <Button onClick={handleAdd} className="sm:w-auto"><Plus className="h-4 w-4" />创建签名密钥</Button>
        </>}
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

      {/* 密钥表单弹窗 */}
      <KeyFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        editingKey={editingKey}
        onSuccess={editingKey ? fetchKeys : handleCreateSuccess}
      />

      {/* 密钥显示弹窗 */}
      <SecretDisplayDialog
        open={secretDialogOpen}
        onOpenChange={setSecretDialogOpen}
        keyData={newKeyData}
      />

      <SignatureGuideDialog open={guideOpen} onOpenChange={setGuideOpen} />

      {/* 确认删除对话框 */}
      <Modal
        panelRef={connectModalDescription}
        open={confirmDialogOpen}
        title="确认删除密钥"
        centered
        width={425}
        closable={false}
        okText="删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        onCancel={() => setConfirmDialogOpen(false)}
        onOk={() => { handleConfirmDelete(); setConfirmDialogOpen(false); }}
      >
        <p data-modal-description className="text-muted-foreground">{keyToDelete
            ? `确定要删除密钥 "${keyToDelete.client_name}" 吗？此操作无法撤销。`
            : ''}</p>
      </Modal>

      {/* 确认重新生成对话框 */}
      <Modal
        panelRef={connectModalDescription}
        open={regenerateDialogOpen}
        title="确认重新生成密钥"
        centered
        width={425}
        closable={false}
        okText="重新生成"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        onCancel={() => setRegenerateDialogOpen(false)}
        onOk={() => { handleConfirmRegenerate(); setRegenerateDialogOpen(false); }}
      >
        <p data-modal-description className="text-muted-foreground">{keyToRegenerate
            ? `确定要重新生成密钥 "${keyToRegenerate.client_name}" 的API Secret吗？旧密钥将立即失效。`
            : ''}</p>
      </Modal>

      {/* 确认改变状态对话框 */}
      <Modal
        panelRef={connectModalDescription}
        open={statusDialogOpen}
        title={keyToChangeStatus?.status === 'active' ? '确认禁用密钥' : '确认启用密钥'}
        centered
        width={425}
        closable={false}
        okText={keyToChangeStatus?.status === 'active' ? '禁用' : '启用'}
        cancelText="取消"
        okButtonProps={{ danger: (keyToChangeStatus?.status === 'active' ? 'destructive' : 'default') === 'destructive' }}
        onCancel={() => setStatusDialogOpen(false)}
        onOk={() => { handleConfirmChangeStatus(); setStatusDialogOpen(false); }}
      >
        <p data-modal-description className="text-muted-foreground">{keyToChangeStatus
            ? `确定要${keyToChangeStatus.status === 'active' ? '禁用' : '启用'}密钥 "${keyToChangeStatus.client_name}" 吗？`
            : ''}</p>
      </Modal>
    </PageShell>
  );
}
