
import { useState } from 'react';
import { Button as AntButton, Tooltip } from 'antd';
import { useAuth } from '@/lib/utils/auth';
import { ColorThemeToggle } from '@/components/layout/theme/color-theme-toggle';
import NotificationIcon from '@/components/notification/NotificationIcon';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { CircleHelp, Menu, PanelLeft, RefreshCw } from 'lucide-react';
import { useAppShellData } from '@/contexts/AppShellDataContext';
import { refreshStartupCache } from '@/lib/utils/startup-cache';

export default function Header({ onMenuClick, isDesktop = false, navExpanded = false }) {
  const { user } = useAuth();
  const { systemConfig } = useAppShellData();
  const [refreshing, setRefreshing] = useState(false);
  const enableThemeSwitch = systemConfig.enable_theme_switch ?? true;
  const menuLabel = isDesktop ? (navExpanded ? '收起侧栏' : '展开侧栏') : (navExpanded ? '关闭导航菜单' : '打开导航菜单');
  const MenuIcon = isDesktop ? PanelLeft : Menu;

  const handleRefreshCache = async () => {
    setRefreshing(true);
    try {
      if (await refreshStartupCache()) toast.success('缓存已刷新');
      else toast.error('部分缓存数据刷新失败，请稍后重试');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <header className="flex h-14 items-center justify-between border-b bg-card px-4 md:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={menuLabel}
          title={menuLabel}
          aria-controls="app-sidebar"
          aria-expanded={navExpanded}
          className="rounded-lg text-muted-foreground hover:text-foreground"
          onClick={onMenuClick}
        >
          <MenuIcon aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
        </Button>
        <h2 className="text-sm font-medium">
          欢迎回来，{user?.real_name || user?.username || '用户'}
        </h2>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        <Button variant="ghost" size="sm" disabled aria-label="操作指南" className="shrink-0 text-muted-foreground max-sm:size-8 max-sm:p-0">
          <CircleHelp aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">操作指南</span>
        </Button>
        {enableThemeSwitch && <ColorThemeToggle />}

        <Tooltip title="刷新缓存">
          <AntButton type="text" aria-label="刷新缓存" loading={refreshing}
            icon={<RefreshCw size={17} aria-hidden="true" />} onClick={handleRefreshCache} />
        </Tooltip>

        {/* 通知图标 */}
        <NotificationIcon />
      </div>
    </header>
  );
}
