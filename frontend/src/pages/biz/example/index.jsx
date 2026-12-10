import { ProTable } from '@ant-design/pro-components/table';
/**
 * 示例业务模块页面
 *
 * 复制此文件到你的业务模块目录，替换 example 为模块名
 * 路由路径：/biz/example
 */

import { useState, useEffect, useCallback } from 'react';
import { exampleApi } from '@/lib/api/biz/example.api';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { toast } from '@/components/ui/toast';
import { BetaSchemaForm } from '@ant-design/pro-components/form';
import { queryFormProps } from '@/components/common/query-form-props';
import { useProTableProps } from '@/components/common/native-table';
import { PageHeader, PageShell, PageSurface, PageToolbar, PageWorkspace } from '@/components/layout/page-shell';
import { useListQuery } from '@/lib/hooks/use-list-query';

export default function ExamplePage() {
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { draftFilters: searchValues, setDraftFilters: setSearchValues, appliedFilters, pagination, setPagination, submit: handleSearch, reset: handleReset, setTotal } = useListQuery();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await exampleApi.getList({
        keyword: appliedFilters.keyword || '',
        page: pagination.page,
        pageSize: pagination.pageSize,
      });
      setData(response.data?.items || []);
      if (response.data?.pagination) {
        setTotal(response.data.pagination.total || 0);
      }
    } catch (error) {
      console.error('获取列表失败:', error);
    } finally {
      setIsLoading(false);
    }
  }, [appliedFilters.keyword, pagination.page, pagination.pageSize, setTotal]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDelete = async (id) => {
    try {
      await exampleApi.delete(id);
      toast.success('删除成功');
      fetchData();
    } catch (error) {
      toast.requestError(error, '删除失败');
    }
  };

  // 表格列定义
  const columns = [
    { key: 'title', title: '标题' },
    { key: 'status', title: '状态' },
    { key: 'created_at', title: '创建时间' },
  ];

  // 搜索字段定义
  const searchFields = [
    { key: 'keyword', label: '关键词', placeholder: '请输入关键词' },
  ];

  const tableProps = useProTableProps({
    onRefresh: fetchData,
    columns,
    data,
    loading: isLoading,
    pagination,
    onPageChange: (page) => setPagination(prev => ({ ...prev, page })),
  });

  return (
    <PageShell>
      <PageHeader
        title="示例模块"
        description="浏览和管理示例业务数据"
        actions={(
            <Button onClick={() => { setEditingItem(null); setIsDialogOpen(true); }}>
              <Plus className="mr-2 h-4 w-4" />
              新建
            </Button>
        )}
      />
      <PageWorkspace>
        <PageToolbar>
          <BetaSchemaForm {...queryFormProps({
            fields: searchFields,
            values: searchValues,
            onChange: setSearchValues,
            onSearch: handleSearch,
            onReset: handleReset,
          })} />
        </PageToolbar>
        <PageSurface className="p-0">
          <ProTable {...tableProps} />
        </PageSurface>
      </PageWorkspace>

      {/* 新建/编辑弹窗 */}
      {/* <ExampleDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        item={editingItem}
        onSuccess={() => { setIsDialogOpen(false); fetchData(); }}
      /> */}
    </PageShell>
  );
}
