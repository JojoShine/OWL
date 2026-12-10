
import { useState } from 'react';
import { Button, Dropdown, Tag } from 'antd';
import { ProTable } from '@ant-design/pro-components/table';
import { pageListTableProps, proTableOptions } from '@/components/common/native-table';
import {
  FolderIcon,
  MoreVerticalIcon,
  DownloadIcon,
  EditIcon,
  TrashIcon,
  MoveIcon,
  ShareIcon,
  EyeIcon,
  ChevronRightIcon,
  HomeIcon,
  LockIcon
} from 'lucide-react';
import { Loading } from '@/components/ui/loading';
import { EmptyState } from '@/components/ui/empty-state';
import { usePermission } from '@/lib/hooks/usePermission';
import { formatFileSize, formatDate, getFileIcon, getFileCategoryColor } from '@/lib/utils/file';
import { cn } from '@/lib/utils';

/**
 * 面包屑导航组件
 */
function Breadcrumb({ currentFolder, onNavigate }) {
  return (
    <nav className="flex items-center gap-2 text-sm mb-4">
      <button
        onClick={() => onNavigate(null)}
        className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
      >
        <HomeIcon className="w-4 h-4" />
        <span>我的文件</span>
      </button>

      {currentFolder && (
        <>
          <ChevronRightIcon className="w-4 h-4 text-muted-foreground" />
          <span className="text-foreground font-medium">
            {currentFolder.name}
          </span>
        </>
      )}
    </nav>
  );
}

/**
 * 文件/文件夹项组件（网格视图）
 */
function GridItem({ item, isFolder, onItemClick, onAction }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { canRead: checkRead, canUpdate: checkUpdate, canDelete: checkDelete } = usePermission();

  // 检查文件和文件夹权限
  const canRead = isFolder ? checkRead('folders') : checkRead('files');
  const canUpdate = isFolder ? checkUpdate('folders') : checkUpdate('files');
  const canDelete = isFolder ? checkDelete('folders') : checkDelete('files');

  const FileIconComponent = isFolder ? FolderIcon : getFileIcon(item.original_name || item.name, item.mime_type);

  const handleAction = (action) => {
    setMenuOpen(false);
    onAction(item, action, isFolder);
  };

  return (
    <div className="relative group">
      <div
        onClick={() => onItemClick(item, isFolder)}
        className={cn(
          'flex cursor-pointer flex-col rounded-lg border transition-all duration-200 active:scale-[0.99]',
          isFolder
            ? 'min-h-32 items-start border-border/70 bg-muted/20 p-3.5 hover:-translate-y-0.5 hover:border-foreground/20 hover:bg-muted/45'
            : 'items-center border-border bg-card p-4 hover:border-primary/50 hover:bg-accent'
        )}
      >
        {isFolder ? (
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-background text-foreground/75 ring-1 ring-border/70">
            <FileIconComponent className="h-5 w-5 fill-current" strokeWidth={1.5} />
          </div>
        ) : (
          <FileIconComponent className="mb-2 h-12 w-12 text-muted-foreground" />
        )}

        {/* 名称 */}
        <p className={cn(
          'w-full truncate text-sm font-medium text-foreground',
          isFolder ? 'text-left' : 'px-2 text-center'
        )}>
          {isFolder ? item.name : item.original_name}
        </p>

        {/* 元信息 */}
        <div className={cn(
          'mt-1 flex flex-col gap-1',
          isFolder ? 'h-auto items-start' : 'h-[44px] items-center justify-center'
        )}>
          {!isFolder && (
            <>
              <span className="text-xs text-muted-foreground">
                {formatFileSize(item.size)}
              </span>
              {item.mime_type && (
                <Tag variant="outlined" color={getFileCategoryColor(item.original_name, item.mime_type)}>
                  {item.mime_type.split('/')[1]?.toUpperCase() || 'FILE'}
                </Tag>
              )}
            </>
          )}
          {isFolder && (
            <span className="text-xs tabular-nums text-muted-foreground">
              {item.fileCount !== undefined ? `${item.fileCount} 项` : '文件夹'}
            </span>
          )}
        </div>
      </div>

      {/* 操作菜单按钮 */}
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen(!menuOpen);
          }}
          className="p-1.5 bg-card border border-border rounded-lg hover:bg-accent shadow-sm"
        >
          <MoreVerticalIcon className="w-4 h-4 text-muted-foreground" />
        </button>

        {/* 下拉菜单 */}
        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setMenuOpen(false)}
            />
            <div className="absolute right-0 mt-1 w-48 bg-popover border border-border rounded-lg shadow-lg z-20">
              {!isFolder && (
                <>
                  {canRead && (
                    <button
                      onClick={() => handleAction('preview')}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-accent"
                    >
                      <EyeIcon className="w-4 h-4" />
                      预览
                    </button>
                  )}
                  {canRead && (
                    <button
                      onClick={() => handleAction('download')}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-accent"
                    >
                      <DownloadIcon className="w-4 h-4" />
                      下载
                    </button>
                  )}
                  {canUpdate && (
                    <button
                      onClick={() => handleAction('share')}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-accent"
                    >
                      <ShareIcon className="w-4 h-4" />
                      分享
                    </button>
                  )}
                  {(canRead || canUpdate) && <div className="border-t border-border my-1" />}
                </>
              )}
              {canUpdate && (
                <button
                  onClick={() => handleAction('rename')}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-accent"
                >
                  <EditIcon className="w-4 h-4" />
                  重命名
                </button>
              )}
              {canUpdate && (
                <button
                  onClick={() => handleAction('move')}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-accent"
                >
                  <MoveIcon className="w-4 h-4" />
                  移动
                </button>
              )}
              {canUpdate && (
                <button
                  onClick={() => handleAction('permissions')}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-accent"
                >
                  <LockIcon className="w-4 h-4" />
                  权限
                </button>
              )}
              {canUpdate && canDelete && <div className="border-t border-border my-1" />}
              {canDelete && (
                <button
                  onClick={() => handleAction('delete')}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-destructive/10"
                >
                  <TrashIcon className="w-4 h-4" />
                  删除
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * 文件列表主组件
 */
export default function FileList({
  folders = [],
  files = [],
  currentFolder = null,
  viewMode = 'grid',
  loading = false,
  onRefresh,
  onFolderClick,
  onFileClick,
  onAction
}) {
  const handleItemClick = (item, isFolder) => {
    if (isFolder) {
      // 传递文件夹ID和名称
      onFolderClick?.(item.id, item.name);
    } else {
      onFileClick?.(item);
    }
  };

  const handleAction = (item, action, isFolder) => {
    onAction?.(item, action, isFolder);
  };

  const { canRead, canUpdate, canDelete } = usePermission();
  const listColumns = [
    {
      title: '名称',
      key: 'name',
      render: (_, { item, isFolder }) => {
        const Icon = isFolder ? FolderIcon : getFileIcon(item.original_name, item.mime_type);
        const name = isFolder ? item.name : item.original_name;
        return (
          <div className="flex items-center gap-3">
            <Icon className="size-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <Button type="link" className="h-auto max-w-sm px-0" onClick={() => handleItemClick(item, isFolder)}>{name}</Button>
              {!isFolder && item.mime_type && <div className="text-xs text-muted-foreground">{item.mime_type}</div>}
            </div>
          </div>
        );
      },
    },
    {
      title: '大小',
      key: 'size',
      align: 'right',
      render: (_, { item, isFolder }) => isFolder
        ? (item.fileCount !== undefined ? `${item.fileCount} 项` : '-')
        : formatFileSize(item.size),
    },
    {
      title: '修改时间',
      key: 'updated',
      align: 'right',
      render: (_, { item }) => formatDate(item.updated_at || item.created_at),
    },
    {
      title: '操作',
      key: 'actions',
      align: 'right',
      valueType: 'option',
      disable: true,
      render: (_, { item, isFolder }) => {
        const resource = isFolder ? 'folders' : 'files';
        const items = [
          ...(!isFolder && canRead(resource) ? [
            { key: 'preview', label: '预览', icon: <EyeIcon className="size-4" /> },
            { key: 'download', label: '下载', icon: <DownloadIcon className="size-4" /> },
          ] : []),
          ...(canUpdate(resource) ? [
            ...(!isFolder ? [{ key: 'share', label: '分享', icon: <ShareIcon className="size-4" /> }] : []),
            { key: 'rename', label: '重命名', icon: <EditIcon className="size-4" /> },
            { key: 'move', label: '移动', icon: <MoveIcon className="size-4" /> },
            { key: 'permissions', label: '权限', icon: <LockIcon className="size-4" /> },
          ] : []),
          ...(canDelete(resource) ? [{ key: 'delete', label: '删除', danger: true, icon: <TrashIcon className="size-4" /> }] : []),
        ];
        return items.length ? (
          <Dropdown menu={{ items, onClick: ({ key }) => handleAction(item, key, isFolder) }} trigger={['click']}>
            <Button type="link" size="small" autoInsertSpace={false}
              aria-label={`操作 ${isFolder ? item.name : item.original_name}`}>更多</Button>
          </Dropdown>
        ) : null;
      },
    },
  ];

  const isEmpty = folders.length === 0 && files.length === 0;

  return (
    <div>
      {/* 面包屑导航 */}
      <Breadcrumb
        currentFolder={currentFolder}
        onNavigate={onFolderClick}
      />

      {/* 内容区域 - 添加 min-height 防止抖动，添加 transition 平滑过渡 */}
      <div className="min-h-[400px] transition-opacity duration-200">
        {/* 加载状态 */}
        {viewMode === 'grid' && loading ? (
          <Loading size="md" variant="pulse" />
        ) : viewMode === 'grid' && isEmpty ? (
          /* 空状态 */
          <EmptyState
            icon={FolderIcon}
            title="此文件夹为空"
            description="上传文件或创建新文件夹后，内容会显示在这里"
            className="h-64 animate-in fade-in duration-300"
          />
        ) : (
          /* 文件列表 */
          <div className="animate-in fade-in duration-300">
          {viewMode === 'grid' ? (
            /* 网格视图 */
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {/* 文件夹 */}
              {folders.map(folder => (
                <GridItem
                  key={`folder-${folder.id}`}
                  item={folder}
                  isFolder={true}
                  onItemClick={handleItemClick}
                  onAction={handleAction}
                />
              ))}

              {/* 文件 */}
              {files.map(file => (
                <GridItem
                  key={`file-${file.id}`}
                  item={file}
                  isFolder={false}
                  onItemClick={handleItemClick}
                  onAction={handleAction}
                />
              ))}
            </div>
          ) : (
            <ProTable
              {...pageListTableProps}
              search={false}
              options={proTableOptions(onRefresh)}
              loading={loading}
              locale={{ emptyText: loading ? null : <EmptyState icon={FolderIcon} title="此文件夹为空"
                description="上传文件或创建新文件夹后，内容会显示在这里" /> }}
              columnsState={{ persistenceKey: 'owl-files-pro-columns', persistenceType: 'localStorage' }}
              pagination={false}
              columns={listColumns}
              dataSource={[
                ...folders.map((item) => ({ item, isFolder: true })),
                ...files.map((item) => ({ item, isFolder: false })),
              ]}
              rowKey={({ item, isFolder }) => `${isFolder ? 'folder' : 'file'}-${item.id}`}
              scroll={{ x: 'max-content' }}
            />
          )}
          </div>
        )}
      </div>
    </div>
  );
}
