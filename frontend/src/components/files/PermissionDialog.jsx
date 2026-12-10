import { Button as AntButton, Modal, Table } from 'antd';
import { connectModalDescription } from '@/lib/utils/modal-description';
import { getRequestErrorMessage } from '@/lib/utils/request-error';

import { useCallback, useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/components/ui/toast';
import { fileApi, folderApi, roleApi, filePermissionApi } from '@/lib/api';
import { Plus } from 'lucide-react';

export default function PermissionDialog({ open, onClose, item, isFolder }) {
  const [permissions, setPermissions] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [inherit, setInherit] = useState(true);
  const [permissionToDelete, setPermissionToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Form state for adding permission (roles only)
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [selectedPermission, setSelectedPermission] = useState('read');

  const loadPermissions = useCallback(async () => {
    try {
      setLoading(true);
      const api = isFolder ? folderApi : fileApi;
      const response = await api.getPermissions(item.id);
      setPermissions(response.data || []);
      setInherit(item.inherit_permissions ?? true);
    } catch (error) {
      console.error('Failed to load permissions:', error);
      toast.requestError(error, '加载权限列表失败');
    } finally {
      setLoading(false);
    }
  }, [isFolder, item]);

  const loadRoles = useCallback(async () => {
    try {
      const rolesRes = await roleApi.getRoles({ limit: 100 });
      setRoles(rolesRes.data?.items || []);
    } catch (error) {
      console.error('Failed to load roles:', error);
    }
  }, []);

  useEffect(() => {
    if (open && item) {
      loadPermissions();
      loadRoles();
    }
  }, [item, loadPermissions, loadRoles, open]);

  const handleAddPermission = async () => {
    if (!selectedRoleId) {
      toast.error('请选择角色');
      return;
    }

    try {
      setLoading(true);
      const api = isFolder ? folderApi : fileApi;
      const data = {
        roleId: selectedRoleId,
        permission: selectedPermission,
      };

      await api.addPermission(item.id, data);

      toast.success('权限添加成功');

      // Reset form and reload
      setSelectedRoleId('');
      setSelectedPermission('read');
      await loadPermissions();
    } catch (error) {
      console.error('Failed to add permission:', error);
      toast.requestError(error, getRequestErrorMessage(error, '添加权限失败'));
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePermission = async () => {
    if (permissionToDelete === null || loading || deleting) return;

    try {
      setDeleting(true);
      await filePermissionApi.deletePermission(permissionToDelete);
      setPermissionToDelete(null);
      toast.success('权限删除成功');
      await loadPermissions();
    } catch (error) {
      console.error('Failed to delete permission:', error);
      toast.requestError(error, '删除权限失败');
    } finally {
      setDeleting(false);
    }
  };

  const closePermissions = () => {
    setPermissionToDelete(null);
    onClose();
  };

  const handleInheritChange = async () => {
    try {
      setLoading(true);
      const api = isFolder ? folderApi : fileApi;
      await api.setInherit(item.id, { inherit: !inherit });

      setInherit(!inherit);
      toast.success('继承设置已更新');
    } catch (error) {
      console.error('Failed to update inherit setting:', error);
      toast.requestError(error, '更新继承设置失败');
    } finally {
      setLoading(false);
    }
  };

  const getPermissionLabel = (perm) => {
    const labels = {
      read: '读取',
      write: '编辑',
      delete: '删除',
      admin: '管理',
    };
    return labels[perm] || perm;
  };

  const getDisplayName = (permission) => {
    if (permission.user) {
      return `${permission.user.real_name || permission.user.username}`;
    } else if (permission.role) {
      return permission.role.name;
    }
    return '未知';
  };

  return (
    <>
      <Modal
        panelRef={connectModalDescription}
        open={open}
        onCancel={closePermissions}
        title="权限管理"
        width={672}
        centered
        destroyOnHidden
        styles={{ body: { maxHeight: 'calc(90dvh - 112px)', overflowY: 'auto' } }}
        footer={null}
      >
        <p data-modal-description className="mb-4 text-sm text-muted-foreground">管理{isFolder ? '文件夹' : '文件'}的访问权限</p>
        <div className="space-y-6">
          {/* Inheritance Setting */}
          <div className="rounded-lg border bg-muted/40 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-foreground">权限继承</h3>
                <p className="text-sm text-muted-foreground">
                  {isFolder
                    ? '从父文件夹继承权限'
                    : '从所在文件夹继承权限'}
                </p>
              </div>
              <button
                onClick={handleInheritChange}
                disabled={loading}
                aria-pressed={inherit}
                className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
                  inherit
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                {inherit ? '已启用' : '已禁用'}
              </button>
            </div>
          </div>

          {/* Add Permission Form */}
          <div className="rounded-lg border p-4">
            <h3 className="font-medium mb-4 text-foreground">添加权限</h3>
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Select value={selectedRoleId} onValueChange={setSelectedRoleId}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="选择角色" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={selectedPermission}
                  onValueChange={setSelectedPermission}
                >
                  <SelectTrigger className="sm:w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="read">读取</SelectItem>
                    <SelectItem value="write">编辑</SelectItem>
                    <SelectItem value="delete">删除</SelectItem>
                    <SelectItem value="admin">管理</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  onClick={handleAddPermission}
                  disabled={loading || !selectedRoleId}
                  size="sm"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  添加
                </Button>
              </div>
            </div>
          </div>

          {/* Permissions List */}
          <div className="rounded-lg border p-4">
            <h3 className="font-medium mb-4 text-foreground">当前权限</h3>
            <Table
              size="small"
              pagination={false}
              rowKey="id"
              dataSource={permissions}
              scroll={{ x: 'max-content' }}
              loading={loading}
              locale={{ emptyText: <EmptyState title="暂无权限设置" description="当前项目尚未配置独立权限" compact /> }}
              columns={[
                { title: '授权对象', key: 'subject', render: (_, permission) => getDisplayName(permission) },
                { title: '类型', key: 'type', render: (_, permission) => permission.user ? '用户' : '角色' },
                { title: '权限', dataIndex: 'permission', render: getPermissionLabel },
                {
                  title: '操作',
                  key: 'actions',
                  align: 'right',
                  render: (_, permission) => (
                    <AntButton type="link" danger size="small" autoInsertSpace={false} disabled={loading}
                      title="删除权限" aria-label={`删除 ${getDisplayName(permission)} 的权限`}
                      onClick={() => setPermissionToDelete(permission.id)}>
                      删除
                    </AntButton>
                  ),
                },
              ]}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={closePermissions}>
              关闭
            </Button>
          </div>
        </div>
      </Modal>
      <Modal
        panelRef={connectModalDescription}
        open={open && permissionToDelete !== null}
        title="删除权限"
        width={425}
        centered
        closable={false}
        keyboard={!deleting}
        mask={{ closable: !deleting }}
        okText="删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        cancelButtonProps={{ disabled: deleting }}
        confirmLoading={deleting}
        onCancel={() => setPermissionToDelete(null)}
        onOk={handleDeletePermission}
      >
        <p data-modal-description>确定要删除此权限吗？</p>
      </Modal>
    </>
  );
}
