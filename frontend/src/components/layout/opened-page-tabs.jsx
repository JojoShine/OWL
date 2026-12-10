import { useEffect, useState } from 'react';
import { Tabs } from 'antd';
import { House, Pin } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppShellData } from '@/contexts/AppShellDataContext';
import { getMenuIcon } from '@/lib/config/menu-icons';
import { getBreadcrumbs } from './breadcrumbs';
import './opened-page-tabs.css';

const OVERVIEW = { path: '/dashboard', href: '/dashboard' };

export default function OpenedPageTabs() {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const { businessMenus, systemMenus } = useAppShellData();
  const activePath = pathname.replace(/\/+$/, '') || '/';
  const href = `${pathname}${search}${hash}`;
  const [pages, setPages] = useState([OVERVIEW]);

  useEffect(() => {
    setPages((current) => {
      const stored = current.find((page) => page.path === activePath);
      if (!stored) return [...current, { path: activePath, href }];
      if (stored.href === href) return current;
      return current.map((page) => page === stored ? { ...page, href } : page);
    });
  }, [activePath, href]);

  const close = (path, action) => {
    if (action !== 'remove' || path === OVERVIEW.path) return;
    const index = pages.findIndex((page) => page.path === path);
    if (index < 0) return;
    setPages((current) => current.filter((page) => page.path !== path));
    if (path === activePath) navigate((pages[index + 1] ?? pages[index - 1]).href, { replace: true });
  };

  return (
    <nav aria-label="已打开页面" className="min-w-0 shrink-0 border-b border-border bg-card">
      <Tabs
        className="owl-page-tabs"
        type="editable-card"
        size="small"
        hideAdd
        activeKey={activePath}
        onChange={(path) => navigate(pages.find((page) => page.path === path).href)}
        onEdit={close}
        locale={{ removeAriaLabel: '关闭页签', dropdownAriaLabel: '更多页面' }}
        styles={{ header: { margin: 0 }, body: { display: 'none' }, item: { borderRadius: 0 } }}
        items={pages.map(({ path }) => {
          const pinned = path === OVERVIEW.path;
          const page = getBreadcrumbs(path, businessMenus, systemMenus).at(-1);
          const title = pinned ? '概览' : page?.title || path.split('/').at(-1) || '页面';
          const Icon = pinned ? House : getMenuIcon(page?.icon || 'FileText');
          return {
            key: path,
            closable: !pinned,
            label: (
              <span className="inline-flex items-center gap-2">
                <Icon aria-hidden="true" size={14} className="shrink-0" />
                {title}
                {pinned && <Pin aria-hidden="true" size={12} />}
              </span>
            ),
          };
        })}
      />
    </nav>
  );
}
