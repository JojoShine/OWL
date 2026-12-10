import { Table, Modal, Tag } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { useNativeTable } from '@/components/common/native-table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loading } from '@/components/ui/loading';
import { EmptyState } from '@/components/ui/empty-state';
import { CheckCircle2, XCircle, Clock, TrendingUp, Activity } from 'lucide-react';
import { formatDateTime } from '@/lib/utils/date';
import { apiMonitorApi } from '@/lib/api';

export default function ApiMonitorDetailDialog({ open, onOpenChange, monitor }) {
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    if (!monitor?.id) return;

    setLoading(true);
    try {
      // 并行加载统计和日志
      const [statsRes, logsRes] = await Promise.all([
        apiMonitorApi.getMonitorStats(monitor.id, { hours: 24 }),
        apiMonitorApi.getMonitorLogs(monitor.id, { limit: 20 })
      ]);

      setStats(statsRes.data);
      setLogs(logsRes.data?.items || logsRes.data || []);
    } catch (error) {
      console.error('加载监控详情失败:', error);
    } finally {
      setLoading(false);
    }
  }, [monitor?.id]);

  useEffect(() => {
    if (open && monitor?.id) loadData();
  }, [loadData, monitor?.id, open]);

  /**
   * 渲染状态徽章
   */
  const renderStatusBadge = (status) => {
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
   * 格式化响应时间
   */
  const formatResponseTime = (ms) => {
    if (!ms && ms !== 0) return '-';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const tableProps = useNativeTable({
    data: logs,
    rowKey: "id",

    columns: [
      {
        key: 0,
        label: "时间",
        cellClassName: "tabular-data text-sm",
        width: '180px',
        render: (_, log) => formatDateTime(log.created_at),
      },
      {
        key: 1,
        label: "状态",
        width: '100px',
        render: (_, log) => renderStatusBadge(log.status),
      },
      {
        key: 2,
        label: "状态码",
        cellClassName: "tabular-data",
        width: '100px',
        render: (_, log) => log.status_code || '-',
      },
      {
        key: 3,
        label: "响应时间",
        cellClassName: "tabular-data",
        width: '120px',
        render: (_, log) => formatResponseTime(log.response_time),
      },
      {
        key: 4,
        label: "错误信息",
        cellClassName: "text-sm text-muted-foreground",
        width: 'auto',
        render: (_, log) => log.error_message ? (
            <span className="text-red-600 dark:text-red-400">
              {log.error_message.length > 50
                ? `${log.error_message.substring(0, 50)}...`
                : log.error_message}
            </span>
          ) : '-',
      },
    ],
  });

  if (!monitor) return null;

  return (
    <Modal
      open={open}
      onCancel={() => onOpenChange(false)}
      title={<>监控详情 - {monitor.name}</>}
      width={1200}
      centered
      destroyOnHidden
      styles={{ body: { maxHeight: 'calc(90vh - 112px)', overflowY: 'auto' } }}
      footer={null}
    >
      <div className="space-y-6">
        {/* 基本信息 */}
        <Card className="bg-muted/30 shadow-none">
          <CardHeader>
            <CardTitle className="text-base">配置信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="text-muted-foreground">URL：</span>
                <span className="font-mono break-all">{monitor.url}</span>
              </div>
              <div>
                <span className="text-muted-foreground">方法：</span>
                <Tag variant="outlined">{monitor.method}</Tag>
              </div>
              <div>
                <span className="text-muted-foreground">检测间隔：</span>
                <span className="tabular-data">{monitor.interval}秒</span>
              </div>
              <div>
                <span className="text-muted-foreground">超时时间：</span>
                <span className="tabular-data">{monitor.timeout}秒</span>
              </div>
              <div>
                <span className="text-muted-foreground">期望状态码：</span>
                <span className="tabular-data">{monitor.expect_status}</span>
              </div>
              <div>
                <span className="text-muted-foreground">状态：</span>
                <Tag variant="outlined" color={monitor.enabled ? 'success' : 'default'}>
                  {monitor.enabled ? '已启用' : '已禁用'}
                </Tag>
              </div>
            </div>
            {monitor.expect_response && (
              <div>
                <span className="text-muted-foreground">期望响应内容：</span>
                <span className="font-mono">{monitor.expect_response}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 统计信息 */}
        {stats && (
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  可用率（24h）
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="tabular-data text-2xl font-semibold">
                  {stats.availability !== undefined
                    ? `${stats.availability.toFixed(2)}%`
                    : '-'}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  平均响应时间
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="tabular-data text-2xl font-semibold">
                  {formatResponseTime(stats.avgResponseTime)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  检测次数
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="tabular-data text-2xl font-semibold">
                  {stats.totalChecks || 0}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  成功 {stats.successCount || 0} / 失败 {stats.failedCount || 0}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* 监控日志 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">最近检测记录</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Loading size="sm" variant="pulse" />
            ) : logs.length === 0 ? (
              <EmptyState icon={Activity} title="暂无检测记录" compact className="h-32" />
            ) : (
              <div className="border rounded-lg">
                <Table {...tableProps} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Modal>
  );
}
