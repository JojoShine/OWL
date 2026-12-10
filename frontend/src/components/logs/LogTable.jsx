import { ProTable } from '@ant-design/pro-components/table';
import { Button, Modal, Tag } from 'antd';
import { useState } from 'react';
import { formatDateTime } from '@/lib/utils/date';
import { useProTableProps } from '@/components/common/native-table';
import './LogTable.css';

export default function LogTable({ type, logs, loading, pagination, onPageChange, onPageSizeChange, onRefresh }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);
  const currentPage = pagination?.page ?? 1;
  const pageSize = pagination?.limit ?? 10;
  const totalItems = pagination?.total ?? 0;

  /**
   * 查看详情
   */
  const handleViewDetails = (log) => {
    setSelectedLog(log);
    setDetailsOpen(true);
  };

  /**
   * 获取表头（根据日志类型）
   */
  const getColumns = () => {
    const common = [
      {
        key: 'timestamp',
        label: '时间',
        cellClassName: 'tabular-data',
        render: (value) => formatDateTime(value)
      },
    ];

    const typeColumns = {
      operation: [
        { key: 'user', label: '用户ID' },
        {
          key: 'method',
          label: '方法',
          render: (value) => {
            const colors = {
              GET: 'blue',
              POST: 'green',
              PUT: 'gold',
              DELETE: 'red',
            };
            return (
              <Tag variant="outlined" color={colors[value]}>
                {value}
              </Tag>
            );
          }
        },
        { key: 'url', label: 'URL' },
        { key: 'ip', label: 'IP地址' },
      ],
      login: [
        { key: 'username', label: '用户名' },
        {
          key: 'action',
          label: '操作',
          render: (value) => value === 'login' ? '登录' : value === 'logout' ? '登出' : value
        },
        {
          key: 'status',
          label: '状态',
          render: (value) => (
            <Tag variant="outlined" color={value === 'success' ? 'success' : 'error'}>
              {value === 'success' ? '成功' : '失败'}
            </Tag>
          )
        },
        { key: 'ip', label: 'IP地址' },
        { key: 'message', label: '消息' },
      ],
      system: [
        { key: 'level', label: '级别' },
        { key: 'message', label: '消息' },
      ],
      access: [
        {
          key: 'method',
          label: '方法',
          render: (value) => {
            const colors = {
              GET: 'blue',
              POST: 'green',
              PUT: 'gold',
              DELETE: 'red',
            };
            return (
              <Tag variant="outlined" color={colors[value]}>
                {value}
              </Tag>
            );
          }
        },
        { key: 'url', label: 'URL' },
        { key: 'ip', label: 'IP地址' },
      ],
      error: [
        { key: 'level', label: '级别' },
        { key: 'message', label: '错误消息' },
      ],
      database: [
        {
          key: 'type',
          label: '数据库类型',
          render: (value) => {
            const colors = {
              redis: 'orange',
              postgresql: 'blue',
              sensitive_data_access: 'purple',
            };
            const label = value === 'redis' ? 'Redis' : value === 'postgresql' ? 'PostgreSQL' : value === 'sensitive_data_access' ? '敏感数据访问' : value;
            return (
              <Tag variant="outlined" color={colors[value]}>
                {label}
              </Tag>
            );
          }
        },
        {
          key: 'action',
          label: '操作',
          render: (value, record) => {
            // 登录日志的action
            if (record.type === 'login' || value === 'login' || value === 'logout') {
              return value === 'login' ? '登录' : value === 'logout' ? '登出' : value;
            }

            // 数据库日志的action
            if (record.type === 'redis' || record.type === 'postgresql') {
              const labels = {
                set: 'SET',
                get: 'GET',
                del: 'DEL',
                query: 'QUERY',
              };
              return labels[value] || value;
            }

            // 敏感数据访问的action
            const sensitiveLabels = {
              plain_access_granted: '权限授予',
              password_verify_failed: '密码验证失败',
              batch_masking: '批量脱敏',
            };

            return sensitiveLabels[value] || value;
          }
        },
        {
          key: 'details',
          label: '详情',
          render: (value, record) => {
            // 根据类型显示不同的详情
            if (record.type === 'redis') {
              const parts = [];
              if (record.key) parts.push(`Key: ${record.key}`);
              if (record.ttl) parts.push(`TTL: ${record.ttl}s`);
              if (record.user_id) parts.push(`User: ${record.user_id}`);
              return parts.length > 0 ? parts.join(' | ') : '-';
            }

            if (record.type === 'postgresql') {
              const parts = [];
              if (record.timing) parts.push(`耗时: ${record.timing}`);
              return parts.length > 0 ? parts.join(' | ') : '-';
            }

            return '-';
          }
        },
      ],
    };

    return [...common, ...(typeColumns[type] || [])];
  };

  const columns = getColumns();

  const tableProps = useProTableProps({
    onRefresh,
    columns,
    data: logs,
    loading,
    emptyText: "暂无日志数据",
    pagination: {
      page: currentPage,
      total: totalItems,
      pageSize: pageSize
    },
    onPageChange,
    onPageSizeChange,
    actions: (log) => (
      <Button
        type="link"
        size="small"
        autoInsertSpace={false}
        onClick={() => handleViewDetails(log)}
        aria-label="查看日志详情"
      >
        查看详情
      </Button>
    ),
  });
  const tablePagination = tableProps.pagination && totalItems > pageSize * 5
    ? { ...tableProps.pagination, className: 'owl-log-pagination' }
    : tableProps.pagination;

  return (
    <>
      <ProTable {...tableProps} className={`${tableProps.className} owl-log-table`} pagination={tablePagination} />

      <Modal
        open={detailsOpen}
        onCancel={() => setDetailsOpen(false)}
        title="日志详情"
        width={768}
        centered
        destroyOnHidden
        styles={{ body: { maxHeight: 'calc(90vh - 112px)', overflowY: 'auto' } }}
        footer={null}
      >
        <div className="max-h-[70vh] space-y-4 overflow-y-auto rounded-md bg-muted/30 p-4">
          {/* 基本信息 */}
          {selectedLog && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">类型:</span>
                  <span className="ml-2 font-medium">{selectedLog.type}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">操作:</span>
                  <span className="ml-2 font-medium">{selectedLog.action}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">时间:</span>
                  <span className="tabular-data ml-2 font-medium">{formatDateTime(selectedLog.timestamp)}</span>
                </div>
                {selectedLog.timing && (
                  <div>
                    <span className="text-muted-foreground">耗时:</span>
                    <span className="ml-2 font-medium">{selectedLog.timing}</span>
                  </div>
                )}
              </div>

              {/* SQL 代码框 */}
              {selectedLog.sql && (
                <div className="mt-4">
                  <div className="text-sm font-medium mb-2">SQL 查询:</div>
                  <pre className="bg-muted p-4 rounded-lg text-xs overflow-x-auto border whitespace-pre-wrap break-all">
                    <code>{selectedLog.sql}</code>
                  </pre>
                </div>
              )}

              {/* Redis Key */}
              {selectedLog.key && (
                <div className="mt-4">
                  <div className="text-sm font-medium mb-2">Redis Key:</div>
                  <pre className="bg-muted p-3 rounded-lg text-xs overflow-x-auto border">
                    <code>{selectedLog.key}</code>
                  </pre>
                </div>
              )}

              {/* 其他字段 */}
              {Object.keys(selectedLog).length > 0 && (
                <div className="mt-4">
                  <div className="text-sm font-medium mb-2">完整数据:</div>
                  <pre className="bg-muted p-4 rounded-lg text-xs overflow-x-auto">
                    {JSON.stringify(selectedLog, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
