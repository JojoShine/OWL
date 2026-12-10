import { ProTable } from '@ant-design/pro-components/table';
import { Button, Space, Modal } from 'antd';
import { connectModalDescription } from '@/lib/utils/modal-description';
import React, { useState } from 'react';
import { useProTableProps } from '@/components/common/native-table';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { EmptyState } from '@/components/ui/empty-state';

export default function EmailTemplateTable({
  templates = [],
  onEdit,
  onDelete,
  onPreview,
  isLoading = false,
}) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState(null);

  const handleDeleteClick = (template) => {
    setTemplateToDelete(template);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (templateToDelete && onDelete) {
      onDelete(templateToDelete.id);
    }
    setTemplateToDelete(null);
  };

  const tableProps = useProTableProps({
    data: templates,
    rowKey: "id",

    columns: [
      {
        key: 0,
        label: "模板名称",
        cellClassName: "font-medium",
        render: (_, template) => <code className="text-sm bg-muted px-2 py-1 rounded">
            {template.name}
          </code>,
      },
      {
        key: 1,
        label: "主题",
        onCell: (template) => ({ title: template.subject, className: "max-w-xs truncate" }),
        render: (_, template) => template.subject,
      },
      {
        key: 2,
        label: "描述",
        cellClassName: "max-w-[200px] truncate",
        render: (_, template) => template.description || '-',
      },
      {
        key: 3,
        label: "更新时间",
        cellClassName: "text-sm text-muted-foreground",
        render: (_, template) => template.updated_at ? formatDistanceToNow(new Date(template.updated_at), {
            addSuffix: true,
            locale: zhCN,
          }) : '-',
      },
      {
        key: 4,
        label: "操作",
        valueType: "option",
        align: "right",
        disable: true,
        headerClassName: "text-right",
        cellClassName: "text-right",
        render: (_, template) => <Space size={4}>
            {onPreview && (
              <Button type="link" size="small" autoInsertSpace={false} onClick={() => onPreview(template)}>预览</Button>
            )}
            {onEdit && (
              <Button type="link" size="small" autoInsertSpace={false} onClick={() => onEdit(template)}>编辑</Button>
            )}
            {onDelete && (
              <Button type="link" danger size="small" autoInsertSpace={false} onClick={() => handleDeleteClick(template)}>删除</Button>
            )}
          </Space>,
      },
    ],
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-muted animate-pulse rounded" />
        ))}
      </div>
    );
  }

  if (templates.length === 0) {
    return (
      <div className="rounded-lg border">
        <EmptyState title="暂无邮件模板" description="创建模板后会显示在这里" />
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border">
        <ProTable {...tableProps} />
      </div>

      {/* 删除确认对话框 */}
      <Modal
        panelRef={connectModalDescription}
        open={deleteDialogOpen}
        title="确认删除"
        centered
        width={425}
        closable={false}
        okText="删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        onCancel={() => {
          setTemplateToDelete(null);
          setDeleteDialogOpen(false);
        }}
        onOk={() => {
          handleDeleteConfirm();
          setDeleteDialogOpen(false);
        }}
      >
        <p data-modal-description className="text-muted-foreground">{templateToDelete
          ? `确定要删除模板 "${templateToDelete.name}" 吗？此操作无法撤销。`
          : '确定要删除该模板吗？此操作无法撤销。'}</p>
      </Modal>
    </>
  );
}
