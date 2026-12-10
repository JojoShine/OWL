
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tag } from 'antd';
import { EmptyState } from '@/components/ui/empty-state';
import { Loading } from '@/components/ui/loading';
import { Settings2Icon, CodeIcon, TrashIcon, Trash2Icon } from 'lucide-react';

export default function ConfigsSection({
  configs,
  loading,
  onEdit,
  onGenerate,
  onDeleteCode,
  onDeleteConfig,
}) {
  if (loading) {
    return <Loading size="md" text="正在加载模块配置..." fullHeight />;
  }

  if (configs.length === 0) {
    return (
      <Card className="border-dashed bg-muted/20">
        <CardContent>
          <EmptyState
            icon={Settings2Icon}
            title="暂无模块配置"
            description="请先从“数据库表”标签页初始化配置"
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {configs.map((config) => (
        <Card key={config.id} className="flex flex-col">
          <CardHeader>
            <CardTitle className="text-base">{config.module_name}</CardTitle>
            {config.description && (
              <CardDescription className="text-sm">{config.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            {/* 基本信息 */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">表名：</span>
                <code className="bg-muted px-2 py-1 rounded text-xs">{config.table_name}</code>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">字段数：</span>
                <span>{config.fields?.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">状态：</span>
                {config.page_config ? (
                  <Tag variant="outlined" color="success">已生成</Tag>
                ) : (
                  <Tag variant="outlined">未生成</Tag>
                )}
              </div>
            </div>

            {/* 功能标签 */}
            <div className="space-y-2">
              <span className="text-xs text-muted-foreground">支持功能：</span>
              <div className="flex flex-wrap gap-1">
                {config.enable_create && <Tag variant="outlined">新增</Tag>}
                {config.enable_update && <Tag variant="outlined">编辑</Tag>}
                {config.enable_delete && <Tag variant="outlined">删除</Tag>}
                {config.enable_batch_delete && <Tag variant="outlined">批量删除</Tag>}
                {config.enable_export && <Tag variant="outlined">导出</Tag>}
                {config.enable_import && <Tag variant="outlined">导入</Tag>}
                {!config.enable_create && !config.enable_update && !config.enable_delete &&
                 !config.enable_batch_delete && !config.enable_export && !config.enable_import && (
                  <span className="text-xs text-muted-foreground">-</span>
                )}
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="flex gap-2 pt-4 border-t">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onEdit(config)}
                className="flex-1"
                title="编辑配置"
              >
                <Settings2Icon className="w-4 h-4 mr-1" />
                编辑
              </Button>
              <Button
                size="sm"
                onClick={() => onGenerate(config)}
                className="flex-1"
                title="生成代码"
              >
                <CodeIcon className="w-4 h-4 mr-1" />
                生成
              </Button>
              {config.generated_files?.length > 0 && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => onDeleteCode(config.id)}
                  title="删除生成的代码"
                >
                  <TrashIcon className="w-4 h-4" />
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onDeleteConfig(config.id)}
                title="删除配置"
              >
                <Trash2Icon className="w-4 h-4 text-destructive" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
