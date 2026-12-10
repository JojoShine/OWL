import { Badge, Button, Tag } from 'antd';
import { ProTable } from '@ant-design/pro-components/table';
import React from 'react';
import { useProTableProps } from '@/components/common/native-table';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';

// 通知类型配置
const notificationTypeConfig = {
  info: {
    color: 'processing',
    label: '信息',
  },
  system: {
    color: 'default',
    label: '系统',
  },
  warning: {
    color: 'warning',
    label: '警告',
  },
  error: {
    color: 'error',
    label: '错误',
  },
  success: {
    color: 'success',
    label: '成功',
  },
};

export default function NotificationList({
  notifications = [],
  onMarkAsRead,
  onDelete,
  onNotificationClick,
  onRefresh,
  isLoading = false,
  pagination,
  onPageChange,
  onPageSizeChange,
}) {
  const handleNotificationClick = (notification) => {
    if (onNotificationClick) {
      onNotificationClick(notification);
    }
  };

  const columns = [
    {
      key: 'type',
      label: '类型',
      width: '120px',
      render: (value, notification) => {
        const typeConfig = notificationTypeConfig[value] || notificationTypeConfig.info;
        return (
          <div className="flex items-center gap-2">
            <Tag variant="outlined" color={typeConfig.color}>
              {typeConfig.label}
            </Tag>
            {!notification.is_read && (
              <Badge status="processing" title="未读" />
            )}
          </div>
        );
      },
    },
    {
      key: 'title',
      label: '标题',
      width: '200px',
      render: (value, notification) => (
        <span className={`[overflow-wrap:anywhere] ${notification.is_read ? 'text-muted-foreground' : 'font-medium'}`}>
          {value}
        </span>
      ),
    },
    {
      key: 'content',
      label: '内容',
      minWidth: 160,
      render: (value) => (
        <p className="max-w-xl whitespace-normal text-sm text-muted-foreground line-clamp-2 [overflow-wrap:anywhere]">
          {value}
        </p>
      ),
    },
    {
      key: 'created_at',
      label: '时间',
      width: '150px',
      numeric: true,
      cellClassName: 'text-sm text-muted-foreground',
      render: (value) => value ? formatDistanceToNow(new Date(value), {
        addSuffix: true,
        locale: zhCN,
      }) : '-',
    },
  ];

  const tableProps = useProTableProps({
    columns,
    data: notifications,
    loading: isLoading,
    onRefresh,
    emptyText: "暂无通知",
    pagination,
    onPageChange,
    onPageSizeChange,
    // 旧操作列的本地设置可能保存了禁用勾选状态。
    actionColumn: { key: 'notification-actions', width: 216, disable: false },
    actions: (notification) => (
      <>
        {notification.link && (
          <Button type="link" size="small" autoInsertSpace={false} onClick={() => handleNotificationClick(notification)} aria-label={`查看通知 ${notification.title}`}>查看详情</Button>
        )}
        {!notification.is_read && onMarkAsRead && (
          <Button type="link" size="small" autoInsertSpace={false} onClick={() => onMarkAsRead(notification.id)} aria-label={`标记通知 ${notification.title} 为已读`}>标记已读</Button>
        )}
        {onDelete && (
          <Button type="link" danger size="small" autoInsertSpace={false} onClick={() => onDelete(notification.id)} aria-label={`删除通知 ${notification.title}`}>删除</Button>
        )}
      </>
    ),
  });

  return (
    <ProTable {...tableProps} scroll={{ x: '100%' }} />
  );
}
