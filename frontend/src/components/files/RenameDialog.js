import { Modal } from 'antd';
import { connectModalDescription } from '@/lib/utils/modal-description';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/**
 * 重命名对话框组件
 */
export default function RenameDialog({ open, onClose, item, isFolder, onSuccess }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && item) {
      setName(isFolder ? item.name : item.original_name);
    }
  }, [open, item, isFolder]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      return;
    }

    if (name === (isFolder ? item.name : item.original_name)) {
      onClose();
      return;
    }

    setLoading(true);
    try {
      await onSuccess(name);
      onClose();
    } catch (error) {
      console.error('Failed to rename:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <Modal
      panelRef={connectModalDescription}
      open={open}
      onCancel={() => { if (!loading) onClose(); }}
      title={<>重命名{isFolder ? '文件夹' : '文件'}</>}
      width={448}
      centered
      destroyOnHidden
      closable={!loading}
      footer={null}
    >
      <p data-modal-description className="mb-4 text-sm text-muted-foreground">输入新的名称并确认保存</p>
      <form onSubmit={handleSubmit}>
        <div className="p-6">
          <Label htmlFor="rename-item-name" className="mb-2 block">
            {isFolder ? '文件夹名称' : '文件名'}
          </Label>
          <Input
            id="rename-item-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={`请输入${isFolder ? '文件夹' : '文件'}名称`}
            disabled={loading}
            autoFocus
          />
        </div>

        {/* 底部按钮 */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
          >
            取消
          </Button>
          <Button
            type="submit"
            disabled={loading || !name.trim()}
          >
            {loading ? '重命名中...' : '确定'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
