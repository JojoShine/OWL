import { ProTable } from '@ant-design/pro-components/table';
import { Tag } from 'antd';
import { useProTableProps } from '@/components/common/native-table';

export default function HistorySection({
  history,
  onRefresh,
  loading,
  pagination,
  onPageChange,
  onPageSizeChange
}) {
  // 表格列配置
  const columns = [
    {
      key: 'module_name',
      label: '模块名称',
      cellClassName: 'font-medium py-4',
      render: (_, record) => record.module?.module_name || record.module_name || '-'
    },
    {
      key: 'createdAt',
      label: '生成时间',
      cellClassName: 'py-4',
      render: (value) => value ? new Date(value).toLocaleString('zh-CN') : '-'
    },
    {
      key: 'generated_by',
      label: '操作人',
      cellClassName: 'py-4',
      render: (value) => value || '未知'
    },
    {
      key: 'success',
      label: '状态',
      cellClassName: 'py-4',
      render: (value) => value ? (
        <Tag variant="outlined" color="success">成功</Tag>
      ) : (
        <Tag variant="outlined" color="error">失败</Tag>
      )
    }
  ];

  const tableProps = useProTableProps({
    onRefresh,
    columns,
    data: history,
    loading,
    pagination,
    onPageChange,
    onPageSizeChange,
  });

  return (
    <ProTable {...tableProps} />
  );
}
