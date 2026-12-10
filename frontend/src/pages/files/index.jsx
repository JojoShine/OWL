import { Modal } from 'antd';
import { connectModalDescription } from '@/lib/utils/modal-description';
import { getRequestErrorMessage } from '@/lib/utils/request-error';

import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { useRouter } from '@/lib/navigation';
import {
  FolderIcon,
  UploadIcon,
  PlusIcon,
  GridIcon,
  ListIcon,
  HardDriveIcon,
  RefreshCwIcon
} from 'lucide-react';
import { folderApi, fileApi } from '@/lib/api';
import { formatFileSize } from '@/lib/utils/file';
import { toast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { BetaSchemaForm } from '@ant-design/pro-components/form';
import { queryFormProps } from '@/components/common/query-form-props';
import { PageHeader, PageShell, PageSurface, PageToolbar, PageWorkspace } from '@/components/layout/page-shell';
import FileList from '@/components/files/FileList';
import { useListQuery } from '@/lib/hooks/use-list-query';

const FILE_SEARCH_FIELDS = [
  {
    type: 'text',
    name: 'keyword',
    placeholder: '搜索文件或文件夹...',
  },
];

const INITIAL_FILE_FILTERS = { keyword: '' };

// 对话框组件动态导入 - 仅在需要时加载
const FileUploadDialog = lazy(() => import('@/components/files/FileUploadDialog'));
const NewFolderDialog = lazy(() => import('@/components/files/NewFolderDialog'));
const FilePreviewDialog = lazy(() => import('@/components/files/FilePreviewDialog'));
const FileShareDialog = lazy(() => import('@/components/files/FileShareDialog'));
const RenameDialog = lazy(() => import('@/components/files/RenameDialog'));
const MoveDialog = lazy(() => import('@/components/files/MoveDialog'));
const PermissionDialog = lazy(() => import('@/components/files/PermissionDialog'));

export default function FilesPage() {
  const router = useRouter();

  // 状态管理
  const [currentFolderInfo, setCurrentFolderInfo] = useState(null);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [stats, setStats] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [loading, setLoading] = useState(true);
  const {
    draftFilters: searchValues,
    setDraftFilters: setSearchValues,
    appliedFilters,
    submit: handleSearch,
    reset: handleReset,
  } = useListQuery({ initialFilters: INITIAL_FILE_FILTERS });
  const [selectedItems, setSelectedItems] = useState([]);

  // 对话框状态
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [newFolderDialogOpen, setNewFolderDialogOpen] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [permissionDialogOpen, setPermissionDialogOpen] = useState(false);
  const [currentFile, setCurrentFile] = useState(null);
  const [currentItem, setCurrentItem] = useState(null);
  const [currentItemIsFolder, setCurrentItemIsFolder] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  // 定义加载函数 - 必须在 useEffect 之前定义
  const loadRootContents = useCallback(async () => {
    try {
      setLoading(true);
      const [foldersResponse, filesResponse] = await Promise.all([
        folderApi.getFolders({ parent_id: 'null' }),
        fileApi.getFiles({ folder_id: 'null' })
      ]);
      setFolders(foldersResponse.data?.items || []);
      setFiles(filesResponse.data?.items || []);
    } catch (error) {
      console.error('Failed to load root contents:', error);
      toast.requestError(error, '加载根目录失败');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFolderContents = useCallback(async (folderId) => {
    try {
      setLoading(true);
      const response = await folderApi.getFolderContents(folderId);
      const data = response.data || {};
      setFolders(data.folders || []);
      setFiles(data.files || []);
    } catch (error) {
      console.error('Failed to load folder contents:', error);
      toast.requestError(error, '加载文件夹内容失败');
    } finally {
      setLoading(false);
    }
  }, []);

  // 初始化：加载存储统计和根目录内容
  useEffect(() => {
    let active = true;
    fileApi.getStats()
      .then((response) => {
        if (active) setStats(response.data || {});
      })
      .catch((error) => {
        if (!active) return;
        console.error('Failed to load initial data:', error);
        toast.requestError(error, '加载数据失败');
      });
    loadRootContents();
    return () => { active = false; };
  }, [loadRootContents]);

  // 当前文件夹变化时，加载文件夹内容（仅在非初始化状态下触发）
  useEffect(() => {
    if (currentFolderInfo !== null) {
      loadFolderContents(currentFolderInfo.id);
    }
  }, [currentFolderInfo, loadFolderContents]);

  const handleRefresh = useCallback(() => {
    if (currentFolderInfo) {
      loadFolderContents(currentFolderInfo.id);
    } else {
      loadRootContents();
    }
    fileApi.getStats()
      .then(response => setStats(response.data))
      .catch(error => console.error('Failed to refresh stats:', error));
  }, [currentFolderInfo, loadFolderContents, loadRootContents]);

  const handleFolderClick = async (folderId, folderName = null) => {
    if (folderId === null) {
      setCurrentFolderInfo(null);
      setSelectedItems([]);
      await loadRootContents();
      return;
    }
    if (folderName) {
      setCurrentFolderInfo({ id: folderId, name: folderName });
      setSelectedItems([]);
      return;
    }
    try {
      const response = await folderApi.getFolderById(folderId);
      setCurrentFolderInfo({
        id: response.data.id,
        name: response.data.name,
        parentId: response.data.parentId
      });
      setSelectedItems([]);
    } catch (error) {
      console.error('Failed to get folder info:', error);
      toast.requestError(error, '获取文件夹信息失败');
    }
  };

  const handleFileClick = (file) => {
    setCurrentFile(file);
    setPreviewDialogOpen(true);
  };

  const handleItemAction = async (item, action, isFolder) => {
    setCurrentFile(item);
    switch (action) {
      case 'preview':
        setPreviewDialogOpen(true);
        break;
      case 'download':
        try {
          const response = await fileApi.downloadFile(item.id);
          const url = window.URL.createObjectURL(response.data);
          const link = document.createElement('a');
          link.href = url;
          link.download = item.original_name;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
          toast.success('文件下载成功');
        } catch (error) {
          console.error('Failed to download file:', error);
          toast.requestError(error, '文件下载失败');
        }
        break;
      case 'share':
        setShareDialogOpen(true);
        break;
      case 'rename':
        setCurrentItem(item);
        setCurrentItemIsFolder(isFolder);
        setRenameDialogOpen(true);
        break;
      case 'move':
        setCurrentItem(item);
        setCurrentItemIsFolder(isFolder);
        setMoveDialogOpen(true);
        break;
      case 'copy':
        toast.info('复制功能将在下一步实现');
        break;
      case 'permissions':
        setCurrentItem(item);
        setCurrentItemIsFolder(isFolder);
        setPermissionDialogOpen(true);
        break;
      case 'delete':
        setItemToDelete({ item, isFolder });
        setConfirmDialogOpen(true);
        break;
      default:
        console.warn(`Unknown action: ${action}`);
    }
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    const { item, isFolder } = itemToDelete;
    try {
      if (isFolder) {
        await folderApi.deleteFolder(item.id);
      } else {
        await fileApi.deleteFile(item.id);
      }
      toast.success('删除成功');
      handleRefresh();
    } catch (error) {
      console.error('Failed to delete:', error);
      const errorMessage = getRequestErrorMessage(error, '删除失败');
      toast.requestError(error, errorMessage);
    } finally {
      setItemToDelete(null);
    }
  };

  const handleRename = async (newName) => {
    if (!currentItem) return;
    try {
      if (currentItemIsFolder) {
        await folderApi.updateFolder(currentItem.id, { name: newName });
        toast.success('文件夹重命名成功');
      } else {
        await fileApi.updateFile(currentItem.id, { original_name: newName });
        toast.success('文件重命名成功');
      }
      handleRefresh();
    } catch (error) {
      console.error('Failed to rename:', error);
      const errorMessage = getRequestErrorMessage(error, '重命名失败');
      toast.requestError(error, errorMessage);
      throw error;
    }
  };

  const handleMove = async (targetFolderId) => {
    if (!currentItem) return;
    try {
      if (currentItemIsFolder) {
        await folderApi.updateFolder(currentItem.id, { parent_id: targetFolderId });
        toast.success('文件夹移动成功');
      } else {
        await fileApi.moveFile(currentItem.id, targetFolderId);
        toast.success('文件移动成功');
      }
      handleRefresh();
    } catch (error) {
      console.error('Failed to move:', error);
      const errorMessage = getRequestErrorMessage(error, '移动失败');
      toast.requestError(error, errorMessage);
      throw error;
    }
  };

  const getFilteredItems = () => {
    const searchQuery = appliedFilters.keyword?.trim() || '';
    if (!searchQuery) {
      return { folders, files };
    }
    const query = searchQuery.toLowerCase();
    return {
      folders: folders.filter(folder =>
        folder.name.toLowerCase().includes(query)
      ),
      files: files.filter(file =>
        file.original_name.toLowerCase().includes(query) ||
        file.filename.toLowerCase().includes(query)
      )
    };
  };

  const { folders: filteredFolders, files: filteredFiles } = getFilteredItems();

  return (
    <PageShell>
      <PageHeader
        title="文件管理"
        description="管理您的文件和文件夹"
        actions={(
          <div className="flex min-h-10 items-center gap-2 rounded-md border bg-card px-3 py-2">
          {stats ? (
            <>
              <HardDriveIcon className="w-5 h-5 text-muted-foreground" />
              <div className="text-sm">
                <span className="font-medium text-foreground">
                  {formatFileSize(stats.totalSize)}
                </span>
                <span className="text-muted-foreground ml-1">
                  / {stats.totalFiles} 个文件
                </span>
              </div>
            </>
          ) : (
            <div className="w-32 h-4 bg-muted-foreground/10 rounded animate-pulse" />
          )}
          </div>
        )}
      />

      {/* 操作按钮和搜索 */}
      <PageWorkspace>
        <PageToolbar className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setUploadDialogOpen(true)}>
            <UploadIcon />
            上传文件
          </Button>
          <Button
            variant="outline"
            onClick={() => setNewFolderDialogOpen(true)}
          >
            <PlusIcon />
            新建文件夹
          </Button>
          <Button
            variant="outline"
            onClick={handleRefresh}
          >
            <RefreshCwIcon />
            刷新
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BetaSchemaForm {...queryFormProps({
            fields: FILE_SEARCH_FIELDS,
            values: searchValues,
            onChange: setSearchValues,
            onSearch: handleSearch,
            onReset: handleReset,
            rightActions: (
              <div className="flex items-center gap-0.5 rounded-md border border-border p-0.5">
                <Button
                  variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                  size="icon-sm"
                  onClick={() => setViewMode('grid')}
                >
                  <GridIcon />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                  size="icon-sm"
                  onClick={() => setViewMode('list')}
                >
                  <ListIcon />
                </Button>
              </div>
            ),
          })} />
        </div>
        </PageToolbar>

        {/* 文件列表 */}
        <PageSurface className="p-5 lg:p-3">
        <FileList
          folders={filteredFolders}
          files={filteredFiles}
          currentFolder={currentFolderInfo}
          viewMode={viewMode}
          onRefresh={handleRefresh}
          loading={loading}
          onFolderClick={handleFolderClick}
          onFileClick={handleFileClick}
          onAction={handleItemAction}
        />
        </PageSurface>
      </PageWorkspace>

      {/* 对话框组件 - 仅在打开时渲染 */}
      <Suspense fallback={null}>
      {uploadDialogOpen && (
        <FileUploadDialog
          open={uploadDialogOpen}
          onClose={() => setUploadDialogOpen(false)}
          folderId={currentFolderInfo?.id}
          onUploadComplete={handleRefresh}
        />
      )}
      {newFolderDialogOpen && (
        <NewFolderDialog
          open={newFolderDialogOpen}
          onClose={() => setNewFolderDialogOpen(false)}
          parentFolderId={currentFolderInfo?.id}
          onSuccess={handleRefresh}
        />
      )}
      {previewDialogOpen && (
        <FilePreviewDialog
          open={previewDialogOpen}
          onClose={() => setPreviewDialogOpen(false)}
          file={currentFile}
          onShare={(file) => {
            setCurrentFile(file);
            setPreviewDialogOpen(false);
            setShareDialogOpen(true);
          }}
        />
      )}
      {shareDialogOpen && (
        <FileShareDialog
          open={shareDialogOpen}
          onClose={() => setShareDialogOpen(false)}
          file={currentFile}
        />
      )}
      <Modal
        panelRef={connectModalDescription}
        open={confirmDialogOpen}
        title="确认删除"
        centered
        width={425}
        closable={false}
        okText="删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        onCancel={() => setConfirmDialogOpen(false)}
        onOk={() => { handleConfirmDelete(); setConfirmDialogOpen(false); }}
      >
        <p data-modal-description className="text-muted-foreground">{itemToDelete
            ? `确定要删除 "${itemToDelete.isFolder ? itemToDelete.item.name : itemToDelete.item.original_name}" 吗？此操作无法撤销。`
            : ''}</p>
      </Modal>
      {renameDialogOpen && (
        <RenameDialog
          open={renameDialogOpen}
          onClose={() => setRenameDialogOpen(false)}
          item={currentItem}
          isFolder={currentItemIsFolder}
          onSuccess={handleRename}
        />
      )}
      {moveDialogOpen && (
        <MoveDialog
          open={moveDialogOpen}
          onClose={() => setMoveDialogOpen(false)}
          item={currentItem}
          isFolder={currentItemIsFolder}
          onSuccess={handleMove}
        />
      )}
      {permissionDialogOpen && (
        <PermissionDialog
          open={permissionDialogOpen}
          onClose={() => setPermissionDialogOpen(false)}
          item={currentItem}
          isFolder={currentItemIsFolder}
        />
      )}
      </Suspense>
    </PageShell>
  );
}
