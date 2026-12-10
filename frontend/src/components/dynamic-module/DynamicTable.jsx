import { Button, Tag } from 'antd';
import { ProTable } from '@ant-design/pro-components/table';
import { formatDateTime } from '@/lib/utils/date';
import { maskByType } from '@/lib/utils/mask';
import { useProTableProps } from '@/components/common/native-table';

const enumTagColors = new Map([
  ['default', 'processing'], ['secondary', 'default'], ['outline', 'default'],
  ['destructive', 'error'], ['success', 'success'], ['warning', 'warning'],
  ['info', 'processing'], ['neutral', 'default'],
]);

/**
 * 动态表格组件
 * 根据字段配置动态渲染表格列
 */
export function DynamicTable({
  data = [],
  fields = [],
  loading = false,
  onRefresh,
  onEdit,
  onDelete,
  onView, // 新增：查看回调
  selectedRows = [],
  onSelectRows,
  features = {},
  pagination,
  onPageChange,
  onPageSizeChange,
}) {
  // 只显示在列表中的字段，并按顺序排序
  const listFields = fields
    .filter((f) => f.showInList)
    .sort((a, b) => (a.listSort || 0) - (b.listSort || 0));

  // 格式化字段值
  const formatFieldValue = (value, field) => {
    if (value === null || value === undefined) {
      return '-';
    }

    // ✨ 优先使用 codeMapping 配置
    if (field.codeMapping && field.codeMapping.type === 'enum') {
      const mapping = field.codeMapping.mappings?.[String(value)];
      if (mapping) {
        return (
          <Tag
            variant="outlined"
            color={(typeof mapping.color === 'string' && mapping.color) || enumTagColors.get(mapping.variant) || 'processing'}
          >
            {mapping.label}
          </Tag>
        );
      }
    }

    switch (field.formatType) {
      case 'date':
        // 日期格式化（使用统一的日期工具函数）
        return formatDateTime(value);

      case 'money':
        // 金额格式化
        try {
          return `¥${parseFloat(value).toFixed(2)}`;
        } catch {
          return value;
        }

      case 'enum':
        // 枚举值映射(兼容旧配置)
        if (field.formatOptions?.enumMap) {
          const mapped = field.formatOptions.enumMap[value];
          if (mapped) {
            return (
              <Tag variant="outlined" color={enumTagColors.get(mapped.variant) ?? 'processing'}>
                {mapped.label || value}
              </Tag>
            );
          }
        }
        return value;

      case 'boolean':
        // 布尔值显示
        return (
          <Tag variant="outlined" color={value ? 'success' : 'default'}>
            {value ? '是' : '否'}
          </Tag>
        );

      case 'mask':
        // 脱敏处理 - 兼容旧配置
        if (field.formatOptions?.maskType === 'phone') {
          return value.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
        }
        if (field.formatOptions?.maskType === 'email') {
          return value.replace(/(.{2}).*(@.*)/, '$1***$2');
        }
        return value;

      default:
        // 优先检查新的 displayRule 配置
        const displayRule = field.formatOptions?.displayRule;
        if (displayRule?.type === 'mask' && displayRule?.maskType) {
          return maskByType(value, displayRule.maskType);
        }

        // 自动检测 ISO 日期字符串并格式化为本地时间
        // 匹配格式如：2026-01-12T07:34:00.000Z 或 2026-01-12 07:34:00.000000 +00:00
        if (typeof value === 'string' && (
          value.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/) ||  // ISO 格式
          value.match(/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}:\d{2}/)     // PostgreSQL 时间戳格式
        )) {
          try {
            return formatDateTime(value);
          } catch {
            // 如果格式化失败，继续执行下面的逻辑
          }
        }

        // 字符串截断
        if (typeof value === 'string' && value.length > 100) {
          return value.substring(0, 100) + '...';
        }

        // 处理对象类型（JSON等）
        if (typeof value === 'object') {
          try {
            return JSON.stringify(value);
          } catch {
            return String(value);
          }
        }

        return value;
    }
  };

  const columns = listFields.map((field) => ({
      key: field.name,
      label: field.label,
      width: field.listWidth,
      headerClassName: field.listAlign === 'center'
        ? 'text-center'
        : field.listAlign === 'right' ? 'text-right' : undefined,
      cellClassName: field.listAlign === 'center'
        ? 'text-center'
        : field.listAlign === 'right' ? 'text-right' : undefined,
      render: (value) => formatFieldValue(value, field),
  }));

  const renderActions = (row) => (
    <>
      <Button type="link" size="small" autoInsertSpace={false} onClick={() => onView?.(row)} aria-label={`查看 ${row.id}`}>查看</Button>
      {features.update ? (
        <Button type="link" size="small" autoInsertSpace={false} onClick={() => onEdit?.(row)} aria-label={`编辑 ${row.id}`}>编辑</Button>
      ) : null}
      {features.delete ? (
        <Button type="link" danger size="small" autoInsertSpace={false} onClick={() => onDelete?.(row)} aria-label={`删除 ${row.id}`}>删除</Button>
      ) : null}
    </>
  );

  const tableProps = useProTableProps({
    onRefresh,
    columns,
    data,
    loading,
    actions: renderActions,
    pagination,
    onPageChange,
    onPageSizeChange,
  });

  return (
    <ProTable {...tableProps} rowSelection={features.batchDelete ? {
      selectedRowKeys: selectedRows,
      preserveSelectedRowKeys: true,
      onSelect: (row, selected) => onSelectRows?.(selected
        ? [...selectedRows, row.id]
        : selectedRows.filter((id) => id !== row.id)),
      onSelectAll: (selected) => onSelectRows?.(selected ? data.map((row) => row.id) : []),
      getCheckboxProps: (row) => ({ 'aria-label': `选择行 ${row.id}`, disabled: loading }),
      getTitleCheckboxProps: () => ({ 'aria-label': '全选', disabled: loading }),
    } : undefined} />
  );
}
