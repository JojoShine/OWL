import { Button, Space, Tag } from 'antd';
import { ProTable } from '@ant-design/pro-components/table';
import { useProTableProps } from '@/components/common/native-table';
import { Loading } from '@/components/ui/loading';
import { EmptyState } from '@/components/ui/empty-state';
import {
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';
import { formatDateTime } from '@/lib/utils/date';

export default function ApiMonitorTable({
  monitors = [],
  loading = false,
  onTest,
  onEdit,
  onDelete,
  onViewDetails
}) {
  /**
   * 渲染状态徽章
   */
  const renderStatusBadge = (status, enabled) => {
    if (!enabled) {
      return <Tag variant="outlined">已禁用</Tag>;
    }

    if (!status) {
      return <Tag variant="outlined">未检测</Tag>;
    }

    const statusConfig = {
      success: {
        icon: CheckCircle2,
        color: 'success',
        label: '成功'
      },
      failed: {
        icon: XCircle,
        color: 'error',
        label: '失败'
      },
      timeout: {
        icon: Clock,
        color: 'warning',
        label: '超时'
      }
    };

    const config = statusConfig[status] || statusConfig.failed;
    const Icon = config.icon;

    return (
      <Tag variant="outlined" color={config.color} icon={<Icon size={12} />}>
        {config.label}
      </Tag>
    );
  };

  /**
   * 渲染HTTP方法徽章
   */
  const renderMethodBadge = (method) => {
    const colors = {
      GET: 'blue',
      POST: 'green',
      PUT: 'gold',
      DELETE: 'red',
      PATCH: 'purple',
    };

    return (
      <Tag variant="outlined" color={colors[method]}>
        {method}
      </Tag>
    );
  };

  /**
   * 格式化响应时间
   */
  const formatResponseTime = (ms) => {
    if (!ms && ms !== 0) return '-';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  /**
   * 截断URL显示
   */
  const truncateUrl = (url, maxLength = 50) => {
    if (!url) return '-';
    if (url.length <= maxLength) return url;
    return (
      <span title={url}>
        {url.substring(0, maxLength)}...
      </span>
    );
  };

  const tableProps = useProTableProps({
    data: monitors,
    rowKey: "id",

    columns: [
      {
        key: 0,
        label: "名称",
        cellClassName: "font-medium",
        width: '200px',
        render: (_, monitor) => monitor.name,
      },
      {
        key: 1,
        label: "URL",
        cellClassName: "text-sm text-muted-foreground",
        width: 'auto',
        render: (_, monitor) => truncateUrl(monitor.url),
      },
      {
        key: 2,
        label: "方法",
        cellClassName: "tabular-data",
        width: '80px',
        render: (_, monitor) => renderMethodBadge(monitor.method),
      },
      {
        key: 3,
        label: "状态",
        width: '120px',
        render: (_, monitor) => renderStatusBadge(monitor.lastLog?.status, monitor.enabled),
      },
      {
        key: 4,
        label: "响应时间",
        cellClassName: "tabular-data",
        width: '100px',
        render: (_, monitor) => formatResponseTime(monitor.lastLog?.response_time),
      },
      {
        key: 5,
        label: "最近检测",
        cellClassName: "tabular-data text-sm",
        width: '180px',
        render: (_, monitor) => monitor.lastLog?.created_at ? formatDateTime(monitor.lastLog.created_at) : '-',
      },
      {
        key: 6,
        label: "操作",
        valueType: "option",
        align: "right",
        disable: true,
        width: '240px',
        render: (_, monitor) => <Space size={4}>
            <Button type="link" size="small" autoInsertSpace={false} onClick={() => onTest?.(monitor)} disabled={!monitor.enabled} aria-label={`立即测试 ${monitor.name}`}>测试</Button>
            <Button type="link" size="small" autoInsertSpace={false} onClick={() => onEdit?.(monitor)} aria-label={`编辑 ${monitor.name}`}>编辑</Button>
            <Button type="link" size="small" autoInsertSpace={false} onClick={() => onViewDetails?.(monitor)} aria-label={`查看 ${monitor.name} 详情`}>查看详情</Button>
            <Button type="link" danger size="small" autoInsertSpace={false} onClick={() => onDelete?.(monitor)} aria-label={`删除 ${monitor.name}`}>删除</Button>
          </Space>,
      },
    ],
  });

  if (loading) {
    return <Loading size="md" variant="pulse" />;
  }

  if (!monitors || monitors.length === 0) {
    return <EmptyState icon={Activity} title="暂无监控配置" description="添加监控后会显示在这里" className="h-64" />;
  }

  return (
    <div className="overflow-hidden rounded-lg border">
      <ProTable {...tableProps} />
    </div>
  );
}
