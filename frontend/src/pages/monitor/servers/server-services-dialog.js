import { Button as AntButton, Table, Modal, Tag } from 'antd';
import { connectModalDescription } from '@/lib/utils/modal-description';
import { getRequestErrorMessage } from '@/lib/utils/request-error';

import { useCallback, useState, useEffect } from 'react';
import { serverMonitorApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EmptyState } from '@/components/ui/empty-state';
import { Loading } from '@/components/ui/loading';
import { Plus, CheckCircle, XCircle } from 'lucide-react';
import { useNativeTable } from '@/components/common/native-table';
import { toast } from '@/components/ui/toast';

export default function ServerServicesDialog({ open, onOpenChange, server }) {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newService, setNewService] = useState({
    port: '',
    service_name: '',
    protocol: 'tcp',
    enabled: true,
  });

  // 加载服务列表
  const fetchServices = useCallback(async () => {
    if (!server || !open) return;

    try {
      setLoading(true);
      const response = await serverMonitorApi.getServerById(server.id);
      const ports = response.data?.ports || [];
      setServices(ports);
    } catch (error) {
      console.error('加载服务列表失败:', error);
      toast.requestError(error, '加载服务列表失败');
    } finally {
      setLoading(false);
    }
  }, [open, server]);

  useEffect(() => {
    if (open && server) {
      fetchServices();
    }
  }, [fetchServices, open, server]);

  // 添加服务
  const handleAddService = async () => {
    if (!newService.port) {
      toast.error('请填写端口号');
      return;
    }

    try {
      await serverMonitorApi.addPort(server.id, newService);
      toast.success('添加成功');
      setShowAddForm(false);
      setNewService({ port: '', service_name: '', protocol: 'tcp', enabled: true });
      fetchServices();
    } catch (error) {
      console.error('添加失败:', error);
      toast.requestError(error, getRequestErrorMessage(error, '添加失败'));
    }
  };

  // 删除服务
  const handleDeleteService = async (portId) => {
    try {
      await serverMonitorApi.deletePort(portId);
      toast.success('删除成功');
      fetchServices();
    } catch (error) {
      console.error('删除失败:', error);
      toast.requestError(error, '删除失败');
    }
  };

  // 切换服务状态
  const handleToggleService = async (port) => {
    const prevEnabled = port.enabled;
    setServices(prev => prev.map(p => p.id === port.id ? { ...p, enabled: !prevEnabled } : p));

    try {
      await serverMonitorApi.updatePort(port.id, { enabled: !prevEnabled });
    } catch (error) {
      setServices(prev => prev.map(p => p.id === port.id ? { ...p, enabled: prevEnabled } : p));
      console.error('切换状态失败:', error);
      toast.requestError(error, '操作失败');
    }
  };

  const servicesTableProps = useNativeTable({
    data: services,
    rowKey: "id",

    loading,
    emptyText: "暂无服务配置",
    columns: [
      {
        key: 0,
        label: "端口",
        cellClassName: "tabular-data font-medium",
        render: (_, port) => port.port,
      },
      { key: 1, label: "服务名称", render: (_, port) => port.service_name || '-' },
      { key: 2, label: "协议", render: (_, port) => <Tag variant="outlined">{port.protocol?.toUpperCase()}</Tag> },
      {
        key: 3,
        label: "启用",
        render: (_, port) => <Switch
            checked={port.enabled}
            onCheckedChange={() => handleToggleService(port)}
          />,
      },
      {
        key: 4,
        label: "状态",
        render: (_, port) => <>{port.last_check_status === 'open' ? (
            <Tag variant="outlined" color="success" icon={<CheckCircle size={12} />}>
              畅通
            </Tag>
          ) : port.last_check_status === 'closed' ? (
            <Tag variant="outlined" color="error" icon={<XCircle size={12} />}>
              不通
            </Tag>
          ) : port.last_check_status === 'timeout' ? (
            <Tag variant="outlined" color="warning">
              超时
            </Tag>
          ) : (
            <Tag variant="outlined">
              待检测
            </Tag>
          )}
          {port.last_checked_at && (
            <div className="tabular-data text-xs text-muted-foreground mt-1">
              {new Date(port.last_checked_at).toLocaleString('zh-CN')}
            </div>
          )}</>,
      },
    ],
    actions: (port) => <AntButton type="link" danger size="small" autoInsertSpace={false} onClick={() => handleDeleteService(port.id)} aria-label={`删除端口 ${port.port}`}>删除</AntButton>,
  });

  return (
    <Modal
      panelRef={connectModalDescription}
      open={open}
      onCancel={() => onOpenChange(false)}
      title={<>{server?.name} - 服务管理</>}
      width={768}
      centered
      destroyOnHidden
      styles={{ body: { maxHeight: 'calc(90vh - 112px)', overflowY: 'auto' } }}
      footer={<>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          关闭
        </Button>
      </>}
    >
      <p data-modal-description className="mb-4 text-sm text-muted-foreground">管理服务器上监控的服务（端口）</p>
      <div className="mt-4 space-y-4">
        {/* 添加服务按钮 */}
        {!showAddForm && (
          <Button onClick={() => setShowAddForm(true)} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            添加服务
          </Button>
        )}

        {/* 添加服务表单 */}
        {showAddForm && (
          <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="port">端口号<span className="ml-1 text-destructive">*</span></Label>
                <Input
                  id="port"
                  type="number"
                  value={newService.port}
                  onChange={(e) => setNewService({ ...newService, port: e.target.value })}
                  placeholder="8080"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="service_name">服务名称</Label>
                <Input
                  id="service_name"
                  value={newService.service_name}
                  onChange={(e) => setNewService({ ...newService, service_name: e.target.value })}
                  placeholder="Web服务"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="protocol">协议</Label>
                <Select
                  value={newService.protocol}
                  onValueChange={(protocol) => setNewService({ ...newService, protocol })}
                >
                  <SelectTrigger id="protocol" className="w-full">
                    <SelectValue placeholder="选择协议" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tcp">TCP</SelectItem>
                    <SelectItem value="udp">UDP</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAddService}>
                确定
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowAddForm(false)}>
                取消
              </Button>
            </div>
          </div>
        )}

        {/* 服务列表 */}
        <Table {...servicesTableProps} />
      </div>
    </Modal>
  );
}
