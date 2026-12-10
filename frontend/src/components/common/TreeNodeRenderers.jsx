import { Button, Space, Tag } from 'antd';
import { Building2 } from 'lucide-react';
import { getMenuIcon } from '@/lib/config/menu-icons';

const menuTypes = {
  menu: { text: '菜单', color: 'processing' },
  button: { text: '按钮', color: 'default' },
  link: { text: '链接', color: 'default' },
};

export function menuTypeTag(type) {
  const { text, color } = menuTypes[type] || menuTypes.menu;
  return <Tag variant="outlined" color={color}>{text}</Tag>;
}

export function hierarchyStatusTag(status) {
  const active = status === 'active';
  return <Tag variant="outlined" color={active ? 'success' : 'default'}>{active ? '启用' : '禁用'}</Tag>;
}

export function HierarchyNodeActions({ node, childLabel, onAddChild, onEdit, onDelete }) {
  return (
    <Space wrap size={4}>
      {onAddChild && <Button type="link" size="small" autoInsertSpace={false}
        aria-label={`给${node.name}添加${childLabel}`} onClick={() => onAddChild(node)}>添加{childLabel}</Button>}
      {onEdit && <Button type="link" size="small" autoInsertSpace={false}
        aria-label={`编辑 ${node.name}`} onClick={() => onEdit(node)}>编辑</Button>}
      {onDelete && <Button danger type="link" size="small" autoInsertSpace={false}
        aria-label={`删除 ${node.name}`} onClick={() => onDelete(node)}>删除</Button>}
    </Space>
  );
}

export function MenuTreeNode({ node, actions }) {
  const Icon = getMenuIcon(node.icon);
  return (
    <>
      <div className="min-w-0 flex-1">
        <Space wrap size={6}>
          <Icon size={16} aria-hidden="true" className="text-muted-foreground" />
          <span className="font-medium">{node.name}</span>
          {menuTypeTag(node.type)}
          {hierarchyStatusTag(node.status)}
          {!node.visible && <Tag variant="outlined">隐藏</Tag>}
        </Space>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
          {node.path && <code>{node.path}</code>}
          {node.permission_code && <code>{node.permission_code}</code>}
          <span>排序 {node.sort ?? '-'}</span>
        </div>
      </div>
      {actions}
    </>
  );
}

export function DepartmentTreeNode({ node, actions }) {
  return (
    <>
      <div className="min-w-0 flex-1">
        <Space wrap size={6}>
          <Building2 size={16} aria-hidden="true" className="text-muted-foreground" />
          <span className="font-medium">{node.name}</span>
          {node.code && <code className="text-xs text-muted-foreground">{node.code}</code>}
          {hierarchyStatusTag(node.status)}
        </Space>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
          {node.leader && <span>负责人 {node.leader.real_name || node.leader.username}</span>}
          {node.description && <span>{node.description}</span>}
          <span>排序 {node.sort ?? '-'}</span>
        </div>
      </div>
      {actions}
    </>
  );
}
