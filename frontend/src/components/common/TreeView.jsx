
import { Button, Tree } from 'antd';
import { ChevronRight, ChevronDown } from 'lucide-react';

/**
 * 树形视图组件 - 用于展示树形结构数据
 *
 * @param {Object} props
 * @param {Array} props.data - 树形数据
 * @param {Function} props.renderNode - 渲染节点内容的函数
 * @param {Function} props.onToggleExpand - 展开/收起回调
 * @param {Set} props.expandedIds - 已展开的节点ID集合
 * @param {Function} props.getChildren - 获取子节点的函数，默认使用 children 属性
 */
export function TreeView({
  data = [],
  renderNode,
  onToggleExpand,
  expandedIds = new Set(),
  getChildren = (node) => node.children || []
}) {
  const toTreeData = (nodes) => nodes.map((node) => ({
    key: node.id,
    node,
    children: toTreeData(getChildren(node) ?? []),
  }));

  return (
    <Tree
      blockNode
      selectable={false}
      virtual={false}
      treeData={toTreeData(data)}
      expandedKeys={[...expandedIds]}
      onExpand={(_, { node }) => onToggleExpand(node.key)}
      classNames={{ item: 'border-b border-border last:border-b-0' }}
      styles={{ root: { background: 'transparent' }, itemSwitcher: { alignSelf: 'center' } }}
      titleRender={({ node }) => (
        <div className="flex min-w-0 flex-wrap items-center gap-2 px-2 py-3">
          {renderNode(node)}
        </div>
      )}
      switcherIcon={({ isLeaf, expanded, data: item }) => {
        if (isLeaf) return null;
        const Icon = expanded ? ChevronDown : ChevronRight;
        return (
          <Button
            type="text"
            size="small"
            icon={<Icon size={16} />}
            aria-label={`${expanded ? '收起' : '展开'}${item.node.name ?? item.key}`}
            aria-expanded={expanded}
          />
        );
      }}
    />
  );
}
