import { Modal } from 'antd';
import { connectModalDescription } from '@/lib/utils/modal-description';
import { getRequestErrorMessage } from '@/lib/utils/request-error';

import { useState } from 'react';
import { FolderPlusIcon } from 'lucide-react';
import { folderApi } from '@/lib/api';
import { toast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/**
 * 新建文件夹对话框
 */
export default function NewFolderDialog({ open, onClose, parentFolderId, onSuccess }) {
  const [folderName, setFolderName] = useState('');
  const [creating, setCreating] = useState(false);

  /**
   * 处理创建
   */
  const handleCreate = async () => {
    if (!folderName.trim()) {
      toast.warning('请输入文件夹名称');
      return;
    }

    setCreating(true);

    try {
      await folderApi.createFolder({
        name: folderName.trim(),
        parent_id: parentFolderId || null
      });

      toast.success('文件夹创建成功');
      setFolderName('');
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Failed to create folder:', error);
      toast.requestError(error, getRequestErrorMessage(error, '创建文件夹失败'));
    } finally {
      setCreating(false);
    }
  };

  /**
   * 处理关闭
   */
  const handleClose = () => {
    if (creating) return;
    setFolderName('');
    onClose();
  };

  /**
   * 处理键盘事件
   */
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleCreate();
    } else if (e.key === 'Escape') {
      handleClose();
    }
  };

  if (!open) return null;

  return (
    <Modal
      panelRef={connectModalDescription}
      open={open}
      onCancel={handleClose}
      title={<span className="flex items-center gap-2">
        <FolderPlusIcon className="w-5 h-5 text-primary" />
        新建文件夹
          </span>}
      width={448}
      centered
      destroyOnHidden
      closable={!creating}
      footer={<>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={creating}
        >
          取消
        </Button>
        <Button
          onClick={handleCreate}
          disabled={creating || !folderName.trim()}
        >
          {creating ? '创建中...' : '创建'}
        </Button>
      </>}
    >
      <p data-modal-description className="mb-4 text-sm text-muted-foreground">在当前目录中创建一个新文件夹</p>
      <div className="px-6 py-4">
        <Label htmlFor="new-folder-name" className="mb-2 block">
          文件夹名称
        </Label>
        <Input
          id="new-folder-name"
          type="text"
          value={folderName}
          onChange={(e) => setFolderName(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入文件夹名称"
          autoFocus
          disabled={creating}
        />
      </div>
    </Modal>
  );
}
