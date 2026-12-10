import { Modal, Tag } from 'antd';
import { connectModalDescription } from '@/lib/utils/modal-description';
import { getRequestErrorMessage } from '@/lib/utils/request-error';

import { useState, useEffect, useMemo } from 'react';
import { menuApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Plus } from 'lucide-react';
import { BetaSchemaForm } from '@ant-design/pro-components/form';
import { queryFormProps } from '@/components/common/query-form-props';
import { HierarchyViews } from '@/components/common/HierarchyViews';
import { HierarchyNodeActions, MenuTreeNode, hierarchyStatusTag, menuTypeTag } from '@/components/common/TreeNodeRenderers';
import MenuFormDialog from '@/components/menus/menu-form-dialog';
import { toast } from '@/components/ui/toast';
import { usePermission } from '@/lib/hooks/usePermission';
import { useListQuery } from '@/lib/hooks/use-list-query';
import { PageHeader, PageShell, PageSurface, PageToolbar, PageWorkspace } from '@/components/layout/page-shell';

const INITIAL_SEARCH_VALUES = {
  keyword: '',
  type: 'all',
  status: 'all',
};

const menuColumns = [
  { key: 'name', label: '菜单名称', cellClassName: 'font-medium' },
  { key: 'parentName', label: '上级菜单', render: (name) => name || '-' },
  { key: 'type', label: '类型', render: menuTypeTag },
  { key: 'path', label: '路由', width: 200, ellipsis: true, render: (path) => path ? <code>{path}</code> : '-' },
  { key: 'permission_code', label: '权限标识', width: 160, ellipsis: true, render: (code) => code ? <code>{code}</code> : '-' },
  { key: 'visible', label: '可见性', render: (visible) => <Tag variant="outlined">{visible ? '显示' : '隐藏'}</Tag> },
  { key: 'status', label: '状态', render: hierarchyStatusTag },
  { key: 'sort', label: '排序', width: 60 },
];

export default function MenusPage() {
  const { canCreate, canUpdate, canDelete } = usePermission();
  const [menus, setMenus] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState(null);
  const [expandedMenus, setExpandedMenus] = useState(new Set());
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [menuToDelete, setMenuToDelete] = useState(null);
  const {
    draftFilters: searchValues,
    setDraftFilters: setSearchValues,
    appliedFilters,
    submit: handleSearch,
    reset: handleReset,
  } = useListQuery({ initialFilters: INITIAL_SEARCH_VALUES });

  // 获取菜单树
  const fetchMenus = async () => {
    try {
      setIsLoading(true);
      const response = await menuApi.getMenuTree();
      const menusData = response.data?.items || [];
      setMenus(Array.isArray(menusData) ? menusData : []);
      // 默认展开所有一级菜单
      const topLevelIds = (Array.isArray(menusData) ? menusData : []).map(m => m.id);
      setExpandedMenus(new Set(topLevelIds));
    } catch (error) {
      console.error('获取菜单列表失败:', error);
      setMenus([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMenus();
  }, []);

  // 搜索过滤逻辑
  const filteredMenus = useMemo(() => {
    const filterNode = (node) => {
      const matchKeyword = !appliedFilters.keyword ||
        node.name.toLowerCase().includes(appliedFilters.keyword.toLowerCase()) ||
        (node.path && node.path.toLowerCase().includes(appliedFilters.keyword.toLowerCase()));

      const matchType = appliedFilters.type === 'all' || node.type === appliedFilters.type;
      const matchStatus = appliedFilters.status === 'all' || node.status === appliedFilters.status;

      const nodeMatches = matchKeyword && matchType && matchStatus;

      // 如果有子节点，递归过滤
      let filteredChildren = [];
      if (node.children && node.children.length > 0) {
        filteredChildren = node.children
          .map(child => filterNode(child))
          .filter(child => child !== null);
      }

      // 如果节点匹配或有匹配的子节点，则保留该节点
      if (nodeMatches || filteredChildren.length > 0) {
        return {
          ...node,
          children: filteredChildren
        };
      }

      return null;
    };

    return menus
      .map(menu => filterNode(menu))
      .filter(menu => menu !== null);
  }, [appliedFilters, menus]);

  // 新增菜单
  const handleAdd = (parentMenu = null) => {
    setEditingMenu(parentMenu ? { parent_id: parentMenu.id } : null);
    setIsDialogOpen(true);
  };

  // 编辑菜单
  const handleEdit = (menu) => {
    setEditingMenu(menu);
    setIsDialogOpen(true);
  };

  // 删除菜单
  const handleDelete = (menu) => {
    setMenuToDelete(menu);
    setConfirmDialogOpen(true);
  };

  // 确认删除菜单
  const handleConfirmDelete = async () => {
    if (!menuToDelete) return;

    try {
      await menuApi.deleteMenu(menuToDelete.id);
      toast.success('删除菜单成功');
      fetchMenus();
    } catch (error) {
      console.error('删除菜单失败:', error);
      const errorMessage = getRequestErrorMessage(error, '删除失败');
      toast.requestError(error, errorMessage);
    } finally {
      setMenuToDelete(null);
    }
  };

  const actionProps = {
    onAddChild: canCreate('menu') ? handleAdd : undefined,
    onEdit: canUpdate('menu') ? handleEdit : undefined,
    onDelete: canDelete('menu') ? handleDelete : undefined,
  };
  const renderActions = Object.values(actionProps).some(Boolean)
    ? (node) => <HierarchyNodeActions node={node} childLabel="子菜单" {...actionProps} />
    : undefined;
  const searching = appliedFilters.keyword || appliedFilters.type !== 'all' || appliedFilters.status !== 'all';

  // 搜索字段配置
  const searchFields = [
    {
      type: 'text',
      name: 'keyword',
      placeholder: '搜索菜单名称、路径...'
    },
    {
      type: 'select',
      name: 'type',
      placeholder: '选择类型',
      preserveAllValue: true,
      options: [
        { label: '全部类型', value: 'all' },
        { label: '菜单', value: 'menu' },
        { label: '按钮', value: 'button' },
        { label: '链接', value: 'link' }
      ]
    },
    {
      type: 'select',
      name: 'status',
      placeholder: '选择状态',
      preserveAllValue: true,
      options: [
        { label: '全部状态', value: 'all' },
        { label: '启用', value: 'active' },
        { label: '禁用', value: 'inactive' }
      ]
    }
  ];

  // 统计菜单数量
  const countMenus = (menuList) => {
    let count = 0;
    menuList.forEach(menu => {
      count += 1;
      if (menu.children && menu.children.length > 0) {
        count += countMenus(menu.children);
      }
    });
    return count;
  };

  // 统计启用的菜单数量
  const countActiveMenus = (menuList) => {
    let count = 0;
    menuList.forEach(menu => {
      if (menu.status === 'active') count += 1;
      if (menu.children && menu.children.length > 0) {
        count += countActiveMenus(menu.children);
      }
    });
    return count;
  };

  return (
    <PageShell>
      <PageHeader
        title="菜单管理"
        description="配置导航结构、路由与菜单权限。"
        actions={
          canCreate('menu') ? (
            <Button onClick={() => handleAdd()}>
              <Plus className="h-4 w-4 mr-2" />
              新增菜单
            </Button>
          ) : null
        }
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
          <div className="grid grid-cols-2 items-center gap-4 border-b px-4 py-3 text-center text-sm md:grid-cols-4">
            <div>
              <p className="text-muted-foreground">菜单总数</p>
              <p className="text-xl font-semibold tabular-nums">{countMenus(menus)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">一级菜单</p>
              <p className="text-xl font-semibold tabular-nums">{menus.length}</p>
            </div>
            <div>
              <p className="text-muted-foreground">启用菜单</p>
              <p className="text-xl font-semibold tabular-nums">{countActiveMenus(menus)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">隐藏菜单</p>
              <p className="text-xl font-semibold tabular-nums">
                {menus.reduce((count, menu) => {
                  const childHiddenCount = menu.children
                    ? menu.children.filter(c => !c.visible).length
                    : 0;
                  return count + (!menu.visible ? 1 : 0) + childHiddenCount;
                }, 0)}
              </p>
            </div>
          </div>
          <HierarchyViews
            data={filteredMenus}
            onRefresh={fetchMenus}
            columns={menuColumns}
            actions={renderActions}
            renderNode={(node, actions) => <MenuTreeNode node={node} actions={actions} />}
            loading={isLoading}
            expandedIds={expandedMenus}
            onExpandedIdsChange={setExpandedMenus}
            empty={<EmptyState
              title={searching ? '未找到匹配的菜单' : '暂无菜单'}
              description={searching ? '请调整检索条件后重试' : '创建菜单后会显示在这里'}
              action={canCreate('menu') ? (
                <Button onClick={() => handleAdd()} variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  创建第一个菜单
                </Button>
              ) : null}
            />}
          />
        </PageSurface>
      </PageWorkspace>

      {/* 菜单表单弹窗 */}
      <MenuFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        menu={editingMenu}
        onSuccess={fetchMenus}
      />

      {/* 确认删除对话框 */}
      <Modal
        panelRef={connectModalDescription}
        open={confirmDialogOpen}
        title="确认删除菜单"
        centered
        width={425}
        closable={false}
        okText="删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        onCancel={() => setConfirmDialogOpen(false)}
        onOk={() => { handleConfirmDelete(); setConfirmDialogOpen(false); }}
      >
        <p data-modal-description className="text-muted-foreground">{menuToDelete
            ? `确定要删除菜单 "${menuToDelete.name}" 吗？如果有子菜单也会一起删除。此操作无法撤销。`
            : ''}</p>
      </Modal>
    </PageShell>
  );
}
